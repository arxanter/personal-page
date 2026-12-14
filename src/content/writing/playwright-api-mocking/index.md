---
title: 'The Hidden Cost of Playwright’s API Mocking (And Our Custom Solution)'
summary: 'How we built a Playwright toolkit at Manychat to handle duplicate API requests, dynamic payloads and WebSocket messages.'
shortTitle: 'The Hidden Cost of Playwright’s API Mocking'
lead: 'In three months, we went from 31 to 145 UI tests at Manychat. One change that helped was giving each Playwright test its own network recording.'
tags: ['Testing', 'Playwright', 'API Mocking', 'WebSockets']
kind: 'article'
published: '2025-08-14'
cover: { 'version': 1, 'seed': 'har' }
source:
  {
    'name': 'Medium (Manychat Tech Blog)',
    'url': 'https://medium.com/manychat-engineering/the-hidden-cost-of-playwrights-api-mocking-and-our-custom-solution-10f1dd5661f9',
    'language': 'en',
  }
---

## Why our mocks kept breaking

Unit and UI tests are [our primary testing approaches](https://medium.com/manychat-engineering/quality-approaches-when-developing-a-product-how-we-avoid-engineering-struggles-35330a7e18d1), with [Playwright](https://playwright.dev) as our major tool for UI testing. For a long time, we relied on a custom-built solution for creating and managing request mocks. Unfortunately, this approach proved highly unstable — mocks weren’t created for all requests, and even minor changes to a single test required rewriting mocks for the entire test file. It significantly slowed down both developing new tests and maintaining existing ones.

We hoped that Playwright built-in API auto-mocking tools would solve our problems, but these out-of-the-box solutions didn’t fully meet our needs and required significant customization to work effectively in our environment.

As the Core team, we took on improving our mocking tools to ensure a smooth developer experience when creating tests.

We identified two goals:

- Redesign the automatic mocking system for API requests
- Implement a tool for managing test environments for each test case

In this article, I’ll share our journey in solving the first of these challenges.

Let’s first review Playwright’s capabilities to create API request mocks. Understanding these fundamental tools and their limitations is essential before we can dive into our custom toolkit implementation, and construct our more sophisticated mocking solution.

## What Playwright provides

Playwright provides two main ways to create mocks for API requests: manually creating mocks directly in tests and automatically creating them using HAR files. Both methods have their advantages, let’s explore how each approach works in practice.

### Manual mocks

In the manual approach, we add a request interceptor following a specific pattern and return pre-made responses:

<!-- prettier-ignore -->
```ts {3,8}
test('should display user list correctly', async ({ page }) => {
  // Mock users API request
  await page.route('**/api/users', async (route) => {
    const mockUsers: User[] = [
      { id: 1, name: 'Anna Johnson', email: 'anna@example.com' },
      { id: 2, name: 'Peter Smith', email: 'peter@example.com' }
    ];
    await route.fulfill({ json: mockUsers });
  });

  await page.goto('/users');
  await expect(page.getByText('Anna Johnson')).toBeVisible();
});
```

Sometimes it is not necessary to completely replace the response, but to modify the actual data. For example, to add a test record:

<!-- prettier-ignore -->
```ts
test('should add test admin to user list', async ({ page }) => {
  await page.route('**/api/users', async (route) => {
    const response = await route.fetch();
    const users: AdminUser[] = await response.json();

    // Add test admin user
    users.push({
      id: 999,
      name: 'Test Admin',
      role: 'admin',
      email: 'admin@test.com'
    });

    await route.fulfill({ response, json: users });
  });

  await page.goto('/admin/users');
  await expect(page.getByText('Test Admin')).toBeVisible();
});
```

### Automatic mocking with HAR files

HAR (HTTP Archive) files contain records of real network requests. This approach is especially useful when you need to reproduce complex request sequences or when the API returns large amounts of data.

We first write a HAR file with the real data:

<!-- prettier-ignore -->
```ts
test('should record real API interactions', async ({ page }) => {
  // Enable HAR file recording mode
  await page.routeFromHAR('./tests/fixtures/user-dashboard.har', {
    url: '**/api/**',
    update: true // create/update HAR file
  });

  await page.goto('/dashboard');
  // Perform actions we want to record
  await page.click('[data-testid="load-more-data"]');
  await page.waitForLoadState('networkidle');
});
```

Once written, we can use the HAR file for fast and stable testing:

<!-- prettier-ignore -->
```ts
test('should use recorded data for testing', async ({ page }) => {
  // Replay requests from HAR file
  await page.routeFromHAR('./tests/fixtures/user-dashboard.har', {
    url: '**/api/**',
    update: false // use saved data
  });

  await page.goto('/dashboard');

  // Test runs fast using saved responses
  await expect(page.getByText('Loaded 50 records')).toBeVisible();
});
```

More information can be found at the [documentation page](https://playwright.dev/docs/mock).

### Working with WebSocket connections

Often, besides API requests, modern applications include real-time messaging mechanisms that help keep applications up-to-date and improve the user experience. In our case, this is a WebSocket connection. In most scenarios, covering test cases without creating mocks for WebSocket messages simply isn’t feasible. Let’s examine the out-of-the-box capabilities available for implementing WebSocket message mocks in Playwright. In modern web applications, WebSocket is often used for real-time updates: notifications, chats, live data on dashboards, and more.

While `page.route()` and `page.routeFromHAR()` don't support WebSocket messages, Playwright version [1.48](https://playwright.dev/docs/release-notes#version-148) introduced a new method called `page.routeWebSocket()` that enables WebSocket message interception.

#### Mocking WebSocket interactions

Now you can easily mock WebSocket connections directly in tests:

<!-- prettier-ignore -->
```ts
test('should mock WebSocket chat messages', async ({ page }) => {
  await page.routeWebSocket('wss://chat.example.com/ws', (ws) => {
    ws.onMessage((message) => {
      if (message === 'hello') {
        ws.send('Hi there!');
      }
    });
  });

  await page.goto('/chat');
  await page.click('[data-testid="send-hello"]');
  await expect(page.getByText('Hi there!')).toBeVisible();
});
```

#### Intercepting real WebSocket messages

You can also connect to a real server and modify messages on the fly:

<!-- prettier-ignore -->
```ts
test('should intercept and modify WebSocket data', async ({ page }) => {
  await page.routeWebSocket('wss://api.example.com/ws', (ws) => {
    const server = ws.connectToServer();

    ws.onMessage((message) => {
   // Modify outgoing messages
      const modifiedMessage = message.toString().replace('user', 'test-user');
      server.send(modifiedMessage);
    });

    server.onMessage(message => {
       ws.send(message);
  })
  });

  await page.goto('/app');
// Test continues with modified WebSocket behavior
});
```

This new functionality opens up a wide range of possibilities for testing real-time applications, chat rooms, games, and other systems that use WebSocket connections.

You can read more about it in the [WebSocketRoute documentation](https://playwright.dev/docs/api/class-websocketroute).

## Building our own mocking toolkit

The out-of-the-box tools from Playwright described above have several limitations that prevented us from implementing them without modifications. Among these limitations:

- Large amount of boilerplate code
- Problem of overwriting request records with identical payload
- Problem with requests containing dynamic data in payload
- Lack of support for initialization data, such as data that comes together with index.html

In this section, I propose to gradually move step by step from the out-of-the-box solution to a full-fledged tool that solves all the mentioned problems, while explaining the nature of these problems and how to solve them.

For centralized query interception and processing, it’s best to use [Custom fixtures](https://playwright.dev/docs/test-fixtures). This approach extends the base test runner and minimizes boilerplate code.

Our test runner operates in two modes.

- In **record mode**, we intercept all requests, send them to the backend, process the responses, and save them as mocks.
- In **playback mode**, we still intercept all requests, but instead of contacting the backend, we serve responses from our saved mocks.

### 1. Recording and playback

Let’s create a `withNetworkMocking` utility that will intercept requests for each test and either write them to a HAR file or replay the responses from the HAR mocks — depending on the selected mode. In the examples below we will consider only one variant of request path organization, where all endpoints are located at the `<domain>/api/**` level.

<!-- prettier-ignore -->
```ts file=lib/withNetworkMocking.ts
import { test as base } from '@playwright/test';
import path from 'path';

import { HAR_RECORDS_FOLDER } from './constants';
import { getRecordFileNameByTestInfo } from './utils';

export const withNetworkMocking = (test: typeof base) => {
  test.beforeEach(async ({ page, baseURL }, testInfo) => {
    const fileName = getRecordFileNameByTestInfo(testInfo);

    if (!baseURL) {
      throw Error('Unexpected baseURL value');
    }

    // We use the .zip extension to archive our HAR recordings
    await page.routeFromHAR(path.join(HAR_RECORDS_FOLDER, `${fileName}.zip`), {
      url: `${baseURL}/api/**`,
      notFound: 'abort',
      updateContent: 'embed',
      updateMode: 'minimal',
      update: Boolean(process.env.RECORD),
    });
  });

  return test;
}
```

The `routeFromHAR` method supports recording directly into an archive, for this purpose you should specify `.zip` format as the file extension.

> Similar to when recording, if given HAR file name ends with `.zip`, it is considered an archive containing the HAR file along with network payloads stored as separate entries. You can also extract this archive, edit payloads or HAR log manually and point to the extracted har file. All the payloads will be resolved relative to the extracted har file on the file system. [Link](https://playwright.dev/docs/mock#mocking-with-har-files).

For ease of use, we create separate request mocks for each test case. This approach allows us to flexibly manage the mocks and update the records of only those test cases where changes have occurred, leaving the rest untouched. Let’s implement the function of preparing a filename for the HAR archive.

<!-- prettier-ignore -->
```ts file=lib/utils.ts
export const getRecordFileNameByTestInfo = ({ file, title }: TestInfo) => {
  const preparedFileName = file.split('/').reverse()[0].split('.')[0];
  const preparedTitle = title
    // Allow only alphanumeric characters, underscores, and spaces in file names
    .replace(/[^\w\d\s]+/g, ' ')
    .replace(/\s+/g, '_')
    .toLowerCase()
    .trim();

  return `${preparedFileName}-${preparedTitle}`
}
```

Let’s adjust the npm commands and set a new environment variable for write mode:

<!-- prettier-ignore -->
```jsonc file=package.json
    "start": "playwright test",
    "record": "RECORD=true playwright test",
```

Now we can use `withNetworkMocking` utility in our tests:

<!-- prettier-ignore -->
```ts
import { test } from '@playwright/test';
import { withNetworkMocking } from 'lib/withNetworkMocking';

withNetworkMocking(test);

test('Test name', () => {
/* ..... */
});
```

### 2. Preparing data for the HAR archive

The `routeFromHAR` method has a number of features: on the one hand, they provide stability and predictable behavior, on the other hand, they create certain limitations in usage. Let's examine these limitations and implement response and query processing to address these limitations.

#### Repeated identical queries

When multiple requests with the same payload and parameters are executed during a test, `routeFromHAR` creates only one record (or overwrites an existing record). As a result, on repeated requests (second, third and so on) Playwright cannot return a mock because the existing mock is marked as already used. There are several discussions on Github about this problem (for example, [this one](https://github.com/microsoft/playwright/issues/18288)).

Fortunately, Playwright uses headers to determine the uniqueness of the request. Let’s add logic to create unique headers for requests accessing the same URLs. This solution is based on the approach described in the [comment](https://github.com/microsoft/playwright/issues/18288#issuecomment-2309957338).

<!-- prettier-ignore -->
```ts file=lib/withRequestInterceptor.ts
export const withRequestInterceptor = (page: Page, apiUrl: string) => {
    const requestUrlToSequence = new Map();

    page.route(apiUrl, async (route, request) => {
      const url = request.url();

      const postData = request.postData();

      // https://github.com/microsoft/playwright/issues/18288#issuecomment-2309957338
      // The trick with headers allows us to bypass the problem of mocking requests from har archive when there are several requests to one endpoint
      const previousRequestIndex = requestUrlToSequence.get(url) ?? 0;
      const currentRequestIndex = previousRequestIndex + 1;
      const headers = {
        ...request.headers(),
        'X-Playwright-Sequence': `${currentRequestIndex}`,
      };

      requestUrlToSequence.set(preparedUrl, currentRequestIndex);

      await route.fallback({ headers, url, postData });
    });
}
```

Now let’s add this utility to our `withRecord` and `withCache` helper .

<!-- prettier-ignore -->
```ts file=lib/withNetworkMocking.ts
import { test as base } from '@playwright/test';
import path from 'path';

import { HAR_RECORDS_FOLDER } from './constants';
import { getRecordFileNameByTestInfo } from './utils';

import { withRequestInterceptor } from './withRequestInterceptor'

export const withNetworkMocking = (test: typeof base) => {
  test.beforeEach(async ({ page, baseURL }, testInfo) => {
    const fileName = getRecordFileNameByTestInfo(testInfo);
    const apiUrl = `${baseURL}/api/**`;

    if (!baseURL) {
      throw Error('Unexpected baseURL value');
    }

   // !Important! This middleware should be initialized before any page.route.
    await page.routeFromHAR(path.join(HAR_RECORDS_FOLDER, `${fileName}.zip`), {
      url: apiUrl,
      notFound: 'abort',
      updateContent: 'embed',
      updateMode: 'minimal',
      update: true,
    })
  });

  withRequestInterceptor(page, apiUrl);

 return test;
}
```

> **Important** `page.routeFromHAR()` must be called before any `page.route()` is initialized. Otherwise, the order of the request handlers will be broken and the creation of HAR mocks will not work correctly.

### 3. Handling dynamic values in payloads

Another challenge when working with automatically generated request mocks is handling dynamic data — such as UUIDs, IDs, timestamps and other dynamic data. Imagine: every time you run a test, a new UUID is generated, meaning the payload of the request is constantly changing. As a result, the request interception mechanism cannot find a suitable mock — it is looking for an exact match, but the data is different every time.

To solve this, we can create a handler that normalizes these dynamic values. The solution is straightforward: we intercept unique values in the payload and replace them with static values, using an auto-increment index. This approach guarantees identical requests between recording and playback modes. For example, the first request will get ID “1”, the second will get ID “2”, and so on. This allows us to create predictable test behavior, regardless of real dynamic data.

The interceptor leaves server-generated values alone and reuses any replacement it has already recorded.

```ts
if (responseUUIDSet.has(match)) return match

const recordedValue = uuidMocks.get(match)
if (recordedValue) return recordedValue
```

<!-- prettier-ignore -->
```ts file=lib/withRequestInterceptor.ts
// As an example, we process values that correspond to the UUID format
export const UUID_REG_EXP = /\w{8}-\w{4}-\w{4}-\w{4}-\w{12}/g

export const withRequestInterceptor = (page: Page, apiUrl: string) => {
    const requestUrlToSequence = new Map();

   // !!! New lines
   const responseUUIDSet = new Set<string>()

   page.on('response', async (response) => {
     const url = response.url();

     if (url.includes(baseURL)) {
       // We should handle cases when response has no body
       const data = await response.text().catch(() => '')
       const uuids = data.match(UUID_REG_EXP) || [];
       for (const uuid of uuids) {
         responseUUIDSet.add(uuid);
       }
     }
   })
   // !!! New lines end

    page.route(apiUrl, async (route, request) => {
      const uuidMocks = new Map()
      const url = request.url();
      const preparedUrl = getEndpointWithQueryParams(url, true);
      let postData = request.postData();

      // https://github.com/microsoft/playwright/issues/18288#issuecomment-2309957338
      // The trick with headers allows us to bypass the problem of mocking requests from har archive when there are several requests to one endpoint
      const previousRequestIndex = requestUrlToSequence.get(url) ?? 0;
      const currentRequestIndex = previousRequestIndex + 1;
      const headers = {
        ...request.headers(),
        'X-Playwright-Sequence': `${currentRequestIndex}`,
      };

      // !!! New lines
      // Replace dynamic fields in request's body
      if (postData) {
        postData = postData.replace(UUID_REG_EXP, (match) => {
          // Prevent replacing for uuids which we get from BE
          if (responseUUIDSet.has(match)) {
            return match;
          }

          const recordedValue = uuidMocks.get(match);

          if (recordedValue) {
            return recordedValue;
          }

          const generatedValue = `ui-test-uuid-${uuidMocksIndex}`;

          uuidMocks.set(match, generatedValue);
          uuidMocksIndex += 1;
          return generatedValue;
        })
      }
      // !!! New lines end

      requestUrlToSequence.set(preparedUrl, currentRequestIndex);

      await route.fallback({ headers, url: preparedUrl, postData });
    });
}
```

In this example, we focus on processing the UUID format of values in the payload, but you can extend or modify the regular expression to look for values that require replacement. Depending on your case, you may need additional filtering to distinguish between values that are important for the request and are existing UUIDs on the backend, and those that are generated on the client and do not affect the server response (it sounds strange, but it happens). In addition to UUID, such values can be timestamps, IDs, and more.

To minimize the cases of spoofing unique values received from the backend, we created a new collection (`responseUUIDSet`) that stores all `UUIDs` from server responses. When such a UUID is detected in a request, we leave it unchanged. We also store already replaced values in the `uuidMocks` collection, so that we can consistently replace repeated unique values with the same static identifier each time it is detected in a payload.

> **Note** This solution works for applications that don’t require perfect consistency between request payloads and responses. Problems occur when values need to be restored to their original form. For instance, when UUID “abc123” becomes “mock-uuid-1” but the app needs the original UUID. In these cases, you must also process HAR response mocks to convert static values back to the original dynamic values.

### 4. Replaying WebSocket messages

The last but not least important element of complex mocking is the handling of WebSocket messages.

> **Important** When dealing with WebSocket messages, synchronization can be a major challenge. Simply replaying messages based on timestamps doesn’t always work because it can lead to violation of the logical order of interactions between requests and messages. Imagine this: in API write mode, a request takes 2 seconds to execute, but in replay mode, it takes only 50 milliseconds. The WebSocket message that should follow the request response may arrive too early, completely breaking the logic of the application. The key insight here is that WebSocket messages are often the system’s response to user actions.

Accordingly, the most reliable trigger for replaying WebSocket messages is the receipt of a response to an appropriate API request. The solution to this problem lies in creating a system for grouping messages by their associated requests. The logic of operation is as follows:

1. **Tracking intervals** — we fix the moment of sending each API request and receiving a response to it.
2. **Pooling** — all WebSocket messages received in the interval between sending a request and receiving a response are grouped into a separate pool.
3. **Binding to requests** — each message pool is saved bound to the corresponding API request.
4. Replay **by triggers** — in replay mode send WebSocket messages immediately after receiving a response to a related request

First, let’s implement a class that will store WS messages with binding to API requests for recording mode.

<!-- prettier-ignore -->
```ts file=lib/WebSocketStorage.ts
import { getEndpointWithQueryParams } from './utils';

interface WebSocketRecord {
  messages: unknown[];
  startTime: number;
  endTime: number;
}

export type WebSocketRecords = Record<string, WebSocketRecord[]>;

export class WebSocketStorage {
  private webSocketRecords: WebSocketRecords = {};
  // Buffer for messages that arrive before any WebSocket pool is created
  private messagesWithoutRef: unknown[] = [];

  constructor() {}

  private onApiRequest(url: string) {
   // getEndpointWithQueryParams transforms url and keeps only the path with query params
    const path = getEndpointWithQueryParams(url);
    const pools = this.webSocketRecords[path];
    // Create a new WebSocket pool for this endpoint
    const initPoolData = {
      startTime: Date.now(),
      endTime: 0, // 0 means the pool is still active
      messages: [],
    };

    if (pools) {
      pools.push(initPoolData);
      return;
    }

    // First pool for this endpoint
    this.webSocketRecords[path] = [initPoolData];
  }

  private onApiResponse(url: string) {
    const path = getEndpointWithQueryParams(url);
    // Find the most recent active pool (endTime === 0) for this endpoint
    const pool = [...this.webSocketRecords[path]]
      .filter((item) => item.endTime === 0)
      .sort((a, b) => b.startTime - a.startTime)[0];

    if (!pool) {
      throw Error('Opened pool not found');
    }

    // Close the pool by setting endTime
    pool.endTime = Date.now();

    // Add any buffered messages to this pool before closing
    if (this.messagesWithoutRef.length) {
      pool.messages.push(...this.messagesWithoutRef);
      this.messagesWithoutRef = [];
    }
  }

  private getLastWebSocketPool() {
    const preparedRecords = Object.values(this.webSocketRecords).flat();
    // Try to find the most recent active pool first
    const lastActiveRecord = preparedRecords
      .filter((item) => item.endTime === 0)
      .sort((a, b) => b.startTime - a.startTime)[0];

    // If no active pool found, return the most recently closed one
    return lastActiveRecord ?? preparedRecords.sort((a, b) => b.endTime - a.endTime)[0];
  }

  getHandlers() {
    return {
      onRequest: (url: string) => this.onApiRequest(url),
      onResponse: (url: string) => this.onApiResponse(url),
    };
  }

  recordWebSocketMessage(message: unknown) {
    const pool = this.getLastWebSocketPool();

    // If no pool exists yet, buffer the message
    if (!pool) {
      this.messagesWithoutRef.push(message);
      return;
    }

        // First, add any previously buffered messages to the pool
    if (this.messagesWithoutRef.length) {
      pool.messages.push(...this.messagesWithoutRef);
      this.messagesWithoutRef = [];
    }

    // Then add the current message
    pool.messages.push(message);
  }

  getWebSocketRecords() {
    return this.webSocketRecords;
  }

  сlose() {
    // Handle any remaining buffered messages when the test case is closed
    if (this.messagesWithoutRef.length) {
      const pool = this.getLastWebSocketPool();

      if (pool) {
        pool.messages.push(...this.messagesWithoutRef);
        this.messagesWithoutRef = [];
      }
    }
  }
}
```

<!-- prettier-ignore -->
```ts file=lib/utils/index.ts
/* ... */

// Implementing new helper for WS recording

export const getEndpointWithQueryParams = (url: string) => {
  // Uncorrect full url(path, empty value)
  if (!url.startsWith('http')) {
    return url;
  }

  const preparedUrl = new URL(url);

  const { searchParams, pathname } = preparedUrl;
  const search = searchParams.size ? `?${searchParams.toString()}` : '';

  return `${pathname}${search}`;
}
```

During playback we select the next unused pool for the endpoint and mark it as played.

```ts {4}
const item = records.find((element) => !element.isPassed);
if (!item) return [];

item.isPassed = true;
return item.messages;
```

<!-- prettier-ignore -->
```ts file=lib/WebSocketMessagesPlay.ts
import { getEndpointWithQueryParams } from './utils';
import { WebSocketRecords } from './WebSocketStorage';

export class WebSocketMessagesPlay {
  // Store processed WebSocket records with playback state for each pool
  private data: Record<string, Array<{ isPassed: boolean; messages: unknown[] }>>;

  constructor(data: WebSocketRecords) {
    this.data = {};

    // Transform WebSocketRecords into playable format
    for (const [key, pool] of Object.entries(data)) {
      this.data[key] = pool
        // Sort pools by endTime to ensure chronological playback order
        .sort((a, b) => a.endTime - b.endTime)
        .map((item) => ({
          isPassed: false, // Track whether this pool has been played back
          messages: item.messages,
        }));
    }
  }

  getData(url: string) {
    const path = getEndpointWithQueryParams(url);
    const records = this.data[path];

    // Return empty array if no records exist for this endpoint
    if (!records) {
      return [];
    }

    // Find the next unplayed pool for this endpoint
    const item = records.find((element) => !element.isPassed);

    // Return empty array if all pools have been played
    if (!item) {
      return [];
    }

    // Mark this pool as played and return its messages
    item.isPassed = true;
    return item.messages;
  }
}
```

Now let’s apply the above classes to capture and replay WS messages:

<!-- prettier-ignore -->
```ts file=lib/withWebSocketInterceptor.ts
import { Page, WebSocketRoute } from '@playwright/test';
import { WebSocketStorage } from './WebSocketStorage';
import { WebSocketMessagesPlay } from './WebSocketMessagesPlay';
// The implementation of these utilities depends on your preferences.
import { writeRecordsToFile, loadRecordsFromFile } from './utils';

export const withWebSocketInterceptor = async (page: Page, baseURL: string, fileName: string) => {
  // Check if we're in recording mode based on environment variable
  const isRecordMode = Boolean(process.env.RECORD);

  // Helper function to identify API URLs that should be intercepted
  const isApiUrl = (url: string) => url.startsWith(`${baseURL}/api/`);

  if (isRecordMode) {
    // RECORDING MODE: Capture WebSocket messages and API calls
    const storage = new WebSocketStorage();
    const { onRequest, onResponse, recordWebSocketMessage } = storage.getHandlers();

    // Intercept WebSocket connections to record messages
    // WS_BASE_URL - path to WebSocket endpoint, e.g. 'ws://<domain>/messages'
    await page.routeWebSocket(WS_BASE_URL, (route) => {
      const server = route.connectToServer();

      // Record all messages passing through WebSocket
      server.onMessage((message) => {
        route.send(message); // Forward message to client
        recordWebSocketMessage(message); // Record for later playback
      });
    });

    // Track API request starts to create WebSocket pools
    page.on('request', (request) => {
      const url = request.url();
      if (isApiUrl(url)) {
        onRequest(url);
      }
    });

    // Track API response completions to close WebSocket pools
    page.on('response', (response) => {
      const url = response.url();
      if (isApiUrl(url)) {
        onResponse(url);
      }
    });

    // Save recorded data when page closes
    page.on('close', async () => {
      storage.onClose();
      await writeRecordsToFile(fileName, storage.getWebSocketRecords());
    });

    return; // Exit early in record mode
  }

  // PLAYBACK MODE: Replay recorded WebSocket messages

  // Load recorded data for playback (assuming data is loaded from file)
  const data = await loadRecordsFromFile(fileName);
  const webSocketPlay = new WebSocketMessagesPlay(data.webSocketRecords);

  // Buffer for messages that arrive before WebSocket route is established
  let postponedMessages: unknown[] = [];
  let webSocketRoute: WebSocketRoute | null = null;

  // Set up WebSocket route for message playback
  await page.routeWebSocket(WS_BASE_URL, (route) => {
    webSocketRoute = route;

    // Send initial messages for root endpoint when connection is established
    const messages = webSocketPlay.getData('/');
    messages.forEach((message) => webSocketRoute?.send(message as string));
  });

  // Replay WebSocket messages when corresponding API responses occur
  page.on('response', (response) => {
    const url = response.url();
    if (isApiUrl(url)) {
      const messages = webSocketPlay.getData(url);

      // If WebSocket route isn't ready yet, buffer the messages
      if (!webSocketRoute) {
        postponedMessages.push(...messages);
        console.warn('webSocketRoute is unreachable');
        return;
      }

      // Add small delay after API response to ensure proper message handling by application
      setTimeout(() => {
        // Send both postponed and current messages
        [...postponedMessages, ...messages].forEach((message) =>
          webSocketRoute?.send(message as string)
        );
        postponedMessages = []; // Clear postponed messages buffer
      }, 100);
    }
  });
};
```

#### Proxying outgoing WebSocket messages

In our application, the client application only receives WebSocket messages, but there are implementations where the client side also sends events to the server. If your application also sends client-side WebSocket messages, Playwright provides built-in capabilities to proxy such messages.

You can easily configure interception and modification of outgoing WebSocket messages using the WebSocketRoute API. Detailed implementation examples and various usage scenarios are available in the [official Playwright documentation](https://playwright.dev/docs/api/class-websocketroute).

#### Integration

Now it’s time to integrate all the developments into a single system. Let’s integrate our WebSocket message handler into the existing `withNetworkMocking` utility to get a comprehensive solution for mocking all types of network communications.

<!-- prettier-ignore -->
```ts file=lib/withNetworkMocking.ts
import { test as base } from '@playwright/test';
import path from 'path';

import { HAR_RECORDS_FOLDER } from './constants';
import { getRecordFileNameByTestInfo } from './utils';

import { withRequestInterceptor } from './withRequestInterceptor';
import { withWebSocketInterceptor } from './withWebSocketInterceptor';

export const withNetworkMocking = (test: typeof base) => {
  test.beforeEach(async ({ page, baseURL }, testInfo) => {
    const fileName = getRecordFileNameByTestInfo(testInfo);
    const apiUrl = `${baseURL}/api/**`;

    if (!baseURL) {
      throw Error('Unexpected baseURL value');
    }

   // !Important! This middleware should be initialized before any page.route.
    await page.routeFromHAR(path.join(HAR_RECORDS_FOLDER, `${fileName}.zip`), {
      url: apiUrl,
      notFound: 'abort',
      updateContent: 'embed',
      updateMode: 'minimal',
      update: true,
    })
  });

  withRequestInterceptor(page, apiUrl);
  withWebSocketInterceptor(page, baseUrl, fileName);

  return test;
}
```

### 5. Handling server-side data

Not all data in web applications is passed through standard API calls or WS messages. For example, a server may send initial data — pre-prepared data — along with the main HTML document (index.html), embedding it directly into the HTML. This data can play a key role in the correct display of the page and the generation of subsequent requests.

In such cases, we need to expand our approach to collecting mocks: we need to intercept and reproduce not only API calls, but also data embedded in HTML pages. I will not go into the details of implementing this approach in this article, but if you are interested in this topic or have other scenarios to discuss — let me know in the comments, and I will prepare additional material.

### 6. Using the toolkit

You can integrate this utility globally through global setup configuration or custom test instance extension, or implement it separately in each file. Let’s look at how to add this utility to individual test files where we need to generate network communication mocks.

<!-- prettier-ignore -->
```ts file=tests/test_name.spec.ts
import { test as base, expect } from '@playwright/test';

import { withNetworkMocking } from '../lib/withNetworkMocking';

// Connect network mocking for this testing file
const test = withNetworkMocking(base);

test.describe('...', () => {
  test('...', async ({ page }) => {
    /* ... */
    await expect(page.locator('...')).toBeVisible();
  });
});
```

## What changed in three months

Playwright’s built-in API mocking capabilities provide a solid foundation for UI testing, but they come with certain limitations when applied to complex, real-world applications. These constraints include handling dynamic payloads, managing duplicate requests, and dealing with initialization data. However, these challenges can be effectively addressed through thoughtfully designed custom tools and extensions. By building upon Playwright’s robust core features, we can create a more flexible, reliable, and maintainable testing infrastructure that truly meets the demands of modern web applications and development workflows.

### More UI tests, fewer failed deployments

After implementing this approach and adding test environment configuration tools for each test case, we went beyond just the technical solution. We recognized that even the best tool is useless if the team doesn’t know how to use it, so we conducted several workshops. During these sessions, developers worked hands-on with the new system, experienced firsthand how much easier it made writing UI tests, and got answers to their questions. We demonstrated real examples, walked through typical scenarios, and helped write the first tests with the new toolkit.

> **Key takeaway** In three months, our UI test suite grew from 31 to 145 tests, and the percentage of failed deployments dropped by 80%.

While 145 test scenarios might not seem massive at first glance, the real value was the shift in mindset. UI tests transformed from being a “headache” to becoming an integral and natural part of the development process. Today, every product team allocates time in their sprints to create new UI tests, using them actively to ensure the stability of features under development.

![A person working at a laptop at a meeting table.](./images/laptop-at-meeting-table.jpeg)

I hope this article will help you improve your approaches to UI testing and overcome many common challenges using Playwright. The techniques I’ve shared have been battle-tested in our production environment and have significantly improved our testing efficiency and reliability.

If you’re currently struggling with similar issues in your testing workflow, consider adapting these solutions to your specific context. Remember that investing time in building robust testing infrastructure pays dividends through reduced bugs, faster development cycles, and increased developer confidence.

I’d love to hear about your experiences with Playwright and how you’ve handled these challenges in your own projects. Have you implemented similar solutions? What other approaches have worked well for you? Perhaps you’ve found different ways to tackle WebSocket mocking or server-side data handling? Feel free to share your thoughts, questions, or feedback in the comments on the original Medium post.
