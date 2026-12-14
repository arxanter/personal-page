---
title: 'The Notarization Process for an Electron App on macOS 10.14.5'
summary: 'How we changed our Electron build to sign and notarize a macOS app with electron-builder in 2019.'
shortTitle: 'Notarizing an Electron App on macOS 10.14.5'
lead: 'Our Electron build worked until a macOS update broke the signing step overnight. Here’s how we added notarization to the release process.'
tags: ['Electron', 'macOS', 'Code Signing']
kind: 'article'
published: '2019-06-12'
cover: { 'version': 1, 'seed': 'electron' }
source: { 'name': 'Habr', 'url': 'https://habr.com/ru/articles/455874/', 'language': 'ru' }
---

> **Note** This article describes our 2019 workflow for macOS 10.14.5. The tools and requirements may have changed since then.

## Signing an Electron app

Two years after the Electron.js boom, all the heated flame wars about how bad it is and why anyone needs it have died down. Let’s not reignite them in the comments. Thank you.

Our project uses electron-builder to build the app, but the process for electron-packager is much the same.

The project itself is a launcher for cloud gaming. It starts a native client that provides access to a remote computer.

Signing an app with electron-builder looks straightforward, but for completeness I’ll briefly describe that process too. If you have no trouble signing your app, you can skip this section.

### Signing the application

To sign the application, we need to export the certificates from our Apple developer account. We’ll need:

- Developer ID Application
- Developer ID Installer
- \*3rd Party Mac Developer Application and 3rd Party Mac Developer Installer (if you plan to publish the app on the App Store)

The Developer ID Installer certificate is issued for a specific application, so you need its bundle ID. In electron-builder, this is set with the `appId` parameter in `package.json`.

![The build configuration in package.json sets appId to com.APP_NAME.app.](./images/bundle-id.png 'The bundle ID links the app’s build configuration to its Apple developer account.')

The certificates need to be combined into a single file. To do this, add them to Keychain by double-clicking each certificate.
Then open Keychain, select the certificates you need and click “Export Items” in the context menu. The export gives you a single `.p12` file.

![The Export Items command in Keychain Access.](./images/certificate-export.png 'Exporting the selected certificates together creates a single file for the build.')

Once you have the certificate file, add the following environment variables:

- `CSC_LINK` (the path to the `.p12` certificate file)
- `CSC_KEY_PASSWORD` (the password for the certificate)

If you leave these variables unset, the builder will automatically look for suitable keys in Keychain. Adding these entries lets you specify exactly which certificates you want to use for signing.

After these steps, you can start the build and everything should go smoothly.

It went smoothly until macOS 10.14.5 came out....

## What changed with the release of macOS 10.14.5

A brief aside. One night, while finishing work on a new patch, I decided to leave the production build until morning. I noticed a macOS update had arrived, started it and went to bed.

The next morning, I was surprised to see the build fail with an unfamiliar error while signing the app: “Unnotarized Developer ID”.

> Never put off till tomorrow what you can do today. Benjamin Franklin

### The problem

Starting with macOS 10.14.5, Apple made notarization mandatory. Apple’s first article about it appeared in 2018, but it was this update that made the process mandatory. Here’s what it looks like.

You build the application → send it to Apple’s server → Apple notarizes it → returns a successful notarization status → you run the command to staple the notarization ticket.

For developers using Xcode, you just need to check the notarization box.

![The Xcode distribution dialog offers uploading to Apple’s notary service or exporting without notarizing.](./images/xcode-notarization.png 'The Xcode distribution dialog in 2019 offered notarization as part of the export workflow.')

You can also notarize a built application by running a command in the terminal.

```text
$ xcrun altool --notarize-app --primary-bundle-id "com.example.ote.zip" --username "AC_USERNAME" --password "@keychain:AC_PASSWORD" --file OvernightTextEditor_11.6.8.zip
```

- `primary-bundle-id` — the application’s bundle ID
- `username` — your username on [developer.apple.com](https://developer.apple.com)
- `password` — an “app-specific password”. You can create one at [appleid.apple.com](https://appleid.apple.com) under your developer account.

If you skip notarization, an error dialog appears when a user tries to install the application. Gatekeeper is responsible for checking whether the application is safe. It was what broke the electron-builder build.

![Gatekeeper cannot open LOUDPLAY.app because Apple cannot check it for malicious software.](./images/gatekeeper-warning.jpeg 'The app was signed, but macOS still could not verify it.')

### What the electron-builder build process looked like

After the application was built into an `.app` file, the electron-osx-sign utility signed it. Once the app was signed with a certificate, Gatekeeper started checking it. With the update, Gatekeeper also started checking that the app had been notarized correctly, which prevented the signing process from completing successfully.

![electron-builder builds the app, electron-osx-sign signs and validates it, and electron-builder creates the installer.](./images/signing-before-notarization.png 'Before the change, validation ran immediately after signing.')

### The patch that made notarization possible

GitHub user [Kallin](https://github.com/Kilian) was quick to propose a commit that solved the problem by adding two new settings. The first, `gatekeeperAssess`, disables build validation after signing. The second, `sign`, disables signing the installer file (`.dmg`) with a certificate. This commit was included in electron-builder 20.43.0.

For notarization itself, electron-userland has an electron-notarize module that handles the task. You just need to write a short script and run it using the `afterSign` hook.

## Signing and notarizing the application

![electron-builder builds the app, electron-osx-sign signs it with validation disabled, the afterSign hook runs electron-notarize, and electron-builder creates the installer.](./images/signing-with-notarization.png 'The updated pipeline adds notarization between signing the app and packaging the installer.')

First, check that you have electron-builder version >=20.43.0 installed, and install the electron-notarize package.

Add two environment variables:

- `appleId` — your login on [developer.apple.com](https://developer.apple.com)
- `appleASP` — an “app-specific password” you can create in your account at [appleid.apple.com](https://appleid.apple.com).

![The settings for generating an app-specific password in an Apple account.](./images/environment-variables.png 'The build used a separate app-specific password for notarization.')

Now create a notarization script that will run after the application has been signed.

<!-- prettier-ignore -->
```js file=notarize.js
const notarize = require('electron-notarize').notarize;

module.exports = async (context) => {
    const { electronPlatformName } = context;
    if (electronPlatformName === 'darwin') {
        try {
            console.log('Try notarize app');
            await notarize({
              appBundleId: 'APP_BUNDLE_ID',
              appPath: './dist/mac/APP_NAME.app',
              appleId: process.env.appleId,
              appleIdPassword: process.env.appleASP,
            });
            console.log('Success notarize');
        } catch (err) {
            console.log(err);
        }
  }
};
```

Save it wherever is convenient for you.

For notarization to work correctly, we also need to define which system resources our application can access. To do this, create the file `build/entitlements.mac.inherit.plist`.

```xml file=build/entitlements.mac.inherit.plist
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
  <dict>
    <key>com.apple.security.cs.allow-jit</key>
    <true/>
    <key>com.apple.security.cs.allow-unsigned-executable-memory</key>
    <true/>
    <key>com.apple.security.cs.allow-dyld-environment-variables</key>
    <true/>
    <key>com.apple.security.cs.disable-library-validation</key>
    <true/>
    <key>com.apple.security.cs.disable-executable-page-protection</key>
    <true/>
    <key>com.apple.security.cs.debugger</key>
    <true/>
    <key>com.apple.security.automation.apple-events</key>
    <true/>

  </dict>
</plist>
```

This is what the file contains in my case. Your configuration may be different. [Description of all the fields](https://developer.apple.com/documentation/security/hardened_runtime_entitlements).
The entitlement required for Electron.js is `com.apple.security.cs.allow-unsigned-executable-memory`.

Now update the settings in `package.json`.

In the macOS section:

![The macOS build configuration enables hardenedRuntime, disables gatekeeperAssess and points entitlements to build/entitlements.mac.inherit.plist.](./images/mac-config.png 'The macOS section of the build configuration brings the runtime and entitlements settings together.')

- `gatekeeperAssess` (disables application validation in electron-osx-sign)
- `hardenedRuntime` (lets you define a list of security permissions and access to system resources)
- `entitlements` (the path to the permissions file for our application)

In the general electron-builder settings:

![The general build configuration sets afterSign to ./notarize.js.](./images/after-sign-config.png 'The afterSign hook connects the build to the notarization script.')

- `afterSign` (the path to the notarization script that will run after the application is signed)

Start the build. It may look as though it has hung for a bit, but uploading the file to Apple’s server and waiting for a response takes some time (3 to 10 minutes).

You can check the notarization status in the terminal by running this command:

`$ xcrun altool --notarization-history 0 -u $appleId -p $appleASP`

The response is displayed as a table. The status field can have the value ‘process’, ‘approved’ or ‘invalid’.

![Terminal output showing the notarization history and status of each request.](./images/notarization-history.png 'Each submission has a request ID that can be used to look up its status.')

If the status is ‘invalid’, you can use the request number to see what went wrong.

`$ xcrun altool --notarization-info "RequestUUID" -u $appleId`

That’s the whole signing and notarization process. I hope you find my article useful. Thank you.

### A distribution issue with Telegram

When I sent the application out for testing, I came across an interesting glitch. The application sent through Telegram simply refused to launch. The logs showed that Telegram had quarantined it. I couldn’t find out why or how it happened. The problem doesn’t occur when you send the file via Yandex Disk (or use any other way to download it through a browser).

![A macOS log entry showing the app was quarantined by Telegram.](./images/telegram-quarantine.png 'The log identified Telegram as the source of the quarantine flag.')

## Useful links

- [The electron-notarize repository](https://github.com/electron-userland/electron-notarize)
- [Apple’s article on notarizing applications](https://developer.apple.com/documentation/security/notarizing_your_app_before_distribution)
- [Kallin’s article on the notarization process, which I found while finishing mine](https://kilianvalkhof.com/2019/electron/notarizing-your-electron-application/)
