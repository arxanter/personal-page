---
title: 'Modules in JavaScript'
summary: 'How CommonJS and ES modules handle imports, module resolution, caching and circular dependencies in JavaScript.'
lead: 'What happens when two files import the same module? Following a single import helps explain how JavaScript finds, loads and reuses code.'
tags: ['JavaScript', 'Node.js', 'ESM']
kind: 'article'
published: '2020-12-17'
cover: { 'version': 1, 'seed': 'modules' }
source:
  {
    'name': 'Habr’s Domclick blog',
    'url': 'https://habr.com/ru/companies/domclick/articles/532084/',
    'language': 'ru',
  }
---

Frontend developers use modules every day. It might be a function from a local file or a third-party library from `node_modules`. Today I’ll briefly explain the main module systems in JavaScript and some of the finer points of using them.

## Module system syntax

Two main module system standards remain in modern JavaScript. They are CommonJS, the main one for the Node.js platform, and ESM (ECMAScript 6 modules), which was adopted as the language standard and added to the [ES2015](http://www.ecma-international.org/ecma-262/6.0/#sec-modules) specification.

The history of JavaScript module systems is well described in “[The Evolution of Modular JavaScript](https://habr.com/ru/company/yandex/blog/192874/)” and “[The Journey of a JavaScript Module](https://habr.com/ru/post/181536/)”.

If you’re already familiar with all the syntax of the ESM and CommonJS module systems, you can skip the next section.

## ESM modules

### Named imports and exports

When you need to export several things from a module, use named exports. You do this with the `export` statement.

You can use `export` when declaring a function, variable or class:

<!-- prettier-ignore -->
```js
export function counter() { /* ... */ }

export const getCurrentDate = () => { /* ... */ }

export const awesomeValue  = 42;

export class User { /* ... */ }
```

For larger modules, it’s more convenient to group the exports so you can see everything the module exports in one place:

<!-- prettier-ignore -->
```js
function counter() { /* ... */ }

const awesomeValue = 42;

export { counter, awesomeValue };
```

To import a method, use the `import` statement and specify the parts of the module you want and the path to it:

<!-- prettier-ignore -->
```js
import { counter, awesomeValue } from './modulePath/index.js';

counter();
console.log('Response:', awesomeValue);
```

### Default imports and exports

When you export just one thing from a module file, it’s more convenient to use a default export. To do this, add `default` after the `export` statement:

<!-- prettier-ignore -->
```js
function counter() {  /* ... */ }

export default counter;
```

Importing a module that has a default export:

<!-- prettier-ignore -->
```js
/**
  You can use any name for the imported variable because it isn’t tied
  to the name used inside the module
*/
import rainbowCounter from './modulePath/index.js';

rainbowCounter();
```

### Additional features

Renaming. To change the name of a method when importing or exporting it, use `as`:

<!-- prettier-ignore -->
```js
function counter() { /* ... */ }

export { counter as rainbowCounter };
```

This function can only be imported under its new name:

<!-- prettier-ignore -->
```js
import { rainbowCounter } from './modulePath/index.js';

rainbowCounter();
```

Renaming during import:

<!-- prettier-ignore -->
```js
import { counter as rainbowCounter } from './modulePath/index.js';

rainbowCounter();
```

This syntax is useful when the name you’re importing is already taken. You can also shorten the name of a function, variable or class if it comes up frequently in the file:

<!-- prettier-ignore -->
```js
import { debounce } from 'shared';
import { debounce as _debounce } from 'lodash';
import { awesomeFunctionThatYouNeed as _helper } from 'awesome-lib';
```

Initializing a module without importing any of its parts. Use this when you need to import a module to run the code inside it without importing any of its parts:

<!-- prettier-ignore -->
```js
import './modulePath/index.js';
```

Importing the entire contents of a module. You can import the entire contents of a module into a variable and access the module’s parts as properties of that variable:

<!-- prettier-ignore -->
```js
 import * as customName from './modulePath/index.js';

 customName.counter();
 console.log('Response:', customName.awesomeValue);
```

This syntax is discouraged because a module bundler such as Webpack won’t be able to perform tree shaking correctly when you use it this way.

Re-exporting. There’s a shorthand syntax for re-exporting modules. It can be useful when you need to bring together modules from different files in a single export:

<!-- prettier-ignore -->
```js
export { counter, awesomeValue } from './modulePath/index.js';
```

When re-exporting this way, the names of the module’s parts are preserved, but you can change them with `as`:

<!-- prettier-ignore -->
```js
export { counter as _counter , awesomeValue as _awesomeValue } from './modulePath/index.js';
```

You can re-export default values in much the same way:

<!-- prettier-ignore -->
```js
export { default as moduleName } from './modulePath/index.js';
```

Dynamic imports. In addition to “static” imports, you can load modules asynchronously using the special `import()` expression. Here’s an example:

<!-- prettier-ignore -->
```js
import('./modulePath/index.js')
  .then(moduleObject => { /* ... */ })
  .catch( error => { /* ... */ })
```

This expression returns a promise that resolves to an object containing all the module’s exports on success and rejects with an import error if an exception occurs. Webpack uses dynamic import syntax to create separate chunks.

### Using modules in the browser

Modern browsers support modules natively. To tell the browser that we’re exporting a module and not just an executable JS file, add the `type="module"` attribute to the `script` tag that imports the module.

Let’s look at a small project as an example.

Project structure:

```text
┌─index.html
├─main.js
└─dist
  ├─ module1.js
  └─ module2.js
```

The `main.js` file:

<!-- prettier-ignore -->
```js
import { counter } from './dist/module1';
import { awesomeValue } from './dist/module2';

counter();
console.log('Response:', awesomeValue);
```

Importing the module in `index.html`:

<!-- prettier-ignore -->
```html
<script type="module" src="main.js"></script>
```

From the `type="module"` attribute, the browser understands that the file exports modules and handles it correctly. Note that the import paths in `main.js` (`./dist/module1` and `./dist/module2`) will be resolved to absolute paths based on the current location. The browser will request those files from the server at `/dist/module1` and `/dist/module2`, respectively. This feature has few practical uses, since most projects use a bundler such as Webpack to turn ESM modules into a bundle. However, using ESM modules in the browser can improve page load times by splitting bundles into small pieces and loading them gradually.

## CommonJS

Exporting. CommonJS uses the global objects `module` and `exports` for exports. All you need to do is add a new property to the `exports` object.

<!-- prettier-ignore -->
```js
module.exports.counter = function () { /* ... */ }

module.exports.awesomeValue = 42;

module.exports.getCurrentDate = () => {/* ... */}

module.exports.User = class User { /* ... */ }
```

To make it easier to export parts of a module, the global scope has an `exports` variable that refers to `module.exports`. This means the following export syntax is also possible:

<!-- prettier-ignore -->
```js
exports.counter = function () { /* ... */ }

exports.awesomeValue = 42;
```

CommonJS has something similar to a default import. You simply assign the function you want to export to `module.exports`:

<!-- prettier-ignore -->
```js
module.exports = function () { /* ... */ }
```

Assigning a value directly to `exports` does not work the way a named export does:

<!-- prettier-ignore -->
```js
// This function will not be exported!!!
exports = function () { /* ... */ }
```

Note that if parts of the module have already been exported, they’ll be overwritten and only the last value assigned to `module.exports` will be exported:

<!-- prettier-ignore -->
```js
exports.counter = function () { /* ... */ }

exports.awesomeValue = 42;

module.exports = {};

// counter and awesomeValue will not be exported
```

Importing. To import a module, use `require()` and specify the path to the module:

<!-- prettier-ignore -->
```js
const loadedModule = require('./modulePath/index.js');

loadedModule.counter()
console.log(loadedModule.awesomeValue);
```

You can use destructuring to get the function you need as soon as you import the module:

<!-- prettier-ignore -->
```js
const { counter, awesomeValue  } = require('./modulePath/index.js');

counter()
console.log(awesomeValue);
```

## Working with modules in Node.js

### Support for ESM modules

Until recently Node.js supported only CommonJS, but starting with version 13.2.0 the development team announced support for ESM (ECMAScript 6 module support had been behind an experimental flag since version 8.5.0). You can read about working with ECMAScript 6 modules in Node.js in the development team’s [announcement](https://nodejs.medium.com/announcing-core-node-js-support-for-ecmascript-modules-c5d6dc29b663).

### Looking up modules

All relative paths starting with `./` or `../` are resolved only relative to the project’s working directory. Paths starting with `/` are treated as absolute filesystem paths. In all other cases, Node.js starts looking for modules in the project’s `node_modules` directory (for example, `/home/work/projectN/node_modules`). If it doesn’t find the module it’s looking for, Node.js goes up one level and continues looking there. It repeats this all the way to the root of the filesystem. The search for the library you need looks like this:

```text
/home/work/projectN/node_modules
/home/work/node_modules
/home/node_modules
/node_modules
```

If Node.js can’t find the module in any `node_modules` directory, it has a few more places it checks for the library. These are known as `GLOBAL_FOLDERS`. They include the paths passed through the `NODE_PATH` environment variable and three additional paths that are always present:

```text
$HOME/.node_modules
$HOME/.node_libraries
$PREFIX/lib/node

/**
$HOME - the user’s home directory,
$PREFIX - node_prefix. The path to the installed version of Node.js
*/
```

If you want to see every directory where Node.js looks for modules from the project directory, call the `paths()` method on `require.resolve`.

![Terminal output listing the directories returned by require.resolve.paths().](./images/module-resolution-paths.png 'Node.js looks for dependencies in the project directory and then works its way up the directory tree.')

### Additional properties of `module` and `require`

`module` and `require` have additional properties that can come in handy.

`module.id` — the module’s unique identifier. This is usually the fully resolved path to the module.

`module.children` — an object containing the modules imported in the current file. The keys of this object are `module.id` values:

<!-- prettier-ignore -->
```js
// Location of the file being executed in the filesystem  /home/work/projectN
const { counter, awesomeValue } = require('./modulePath/index.js');

console.log(module.children);
// { '/home/work/projectN/modulePath/index.js':  <Module> }
```

`require.cache` — an object containing information about each imported module. If Node.js finds the module in the cache during import, the module’s code won’t run again and its exports are taken from the cached value. If you need to import the module again from scratch, clear the cached value by deleting it from the cache:

<!-- prettier-ignore -->
```js
delete require.cache['./modulePath/index.js'];
```

## What happens when you import an ES module

When executing a file, the JavaScript engine loads modules in several stages:

- builds a dependency graph
- determines where modules are located and loads the files
- analyzes the modules
- records information about the modules and creates fields for all exported values (without their states)
- runs the module code to get those states
- records the states of the exported parts of the modules

The data structure containing information about a module (its unique identifier, list of dependencies and the states of all exported values) is called [Module Records](https://tc39.es/ecma262/#sec-abstract-module-records).

When a script runs, a dependency graph is built and a record is created for every module it imports. On each import, the `Evaluate()` method inside the module’s Module Record is called. The first time this function is called, the code runs to obtain and save the module’s state. You can read more about this process in “[ES Modules: A Cartoon Deep-Dive](https://web-standards.ru/articles/es-modules-cartoon-dive/)”.

## What happens when a module is imported again

In the previous section, we mentioned the `Evaluate()` method. The next time a module is imported, `Evaluate()` is called again. If the import has already completed successfully, the method returns `undefined` and the module code won’t run. The module’s state is therefore recorded only once.

But one question remains. Does importing a module again create a new Module Record? For example, in this case:

<!-- prettier-ignore -->
```js
import { counter } from './modulePath';
import { counter } from './modulePath';
```

The [`HostResolveImportedModule`](https://tc39.es/ecma262/#sec-hostresolveimportedmodule) method retrieves the Module Record for each `import`. It takes two arguments:

- `referencingScriptOrModule` — the identifier of the current module, where the import is made
- `specifier` — the identifier of the module being imported, `./modulePath` in this case

The specification says that identical pairs of `referencingScriptOrModule` and `specifier` values return the same Module Record instance.

Let’s look at another example in which the same module is imported in several files:

<!-- prettier-ignore -->
```js
/** main.js */
import moduleA from './moduleA.js'
import moduleB from './moduleB.js'

/** moduleB.js */
import moduleA from './moduleA.js
```

Will duplicate Module Records be created for `moduleB.js` here? Let’s look at the specification:

> Multiple different referencingScriptOrModule, specifier pairs may map to the same Module Record instance. The actual mapping semantic is host-defined but typically a normalization process is applied to specifier as part of the mapping process. A typical normalization process would include actions such as alphabetic case folding and expansion of relative and abbreviated path specifiers

So even if `referencingScriptOrModule` differs, the same Module Record instance can be returned when the `specifier` is the same.

However, this does not apply to imports with additional parameters in the `specifier`:

<!-- prettier-ignore -->
```js
import moduleA from './moduleA.js?q=1111'
import _moduleA from './moduleА.js?q=1234'

console.log(moduleA !== _moduleA) // true
```

## Circular dependencies

When modules are deeply nested within one another, a circular dependency can occur:

```text
ModuleA -> ModuleB -> ModuleC -> ModuleD -> ModuleA
```

To make it clearer, this chain of dependencies can be simplified to:

```text
ModuleA <-> ModuleD
```

ES modules can handle circular dependencies natively and process them correctly. How this works is described in detail in the [specification](https://tc39.es/ecma262/#sec-cyclic-module-records). However, ESM modules are rarely used without processing. A module bundler such as Webpack usually uses a transpiler (Babel) to turn them into CommonJS for Node.js, or an executable script (a bundle) for the browser. Circular dependencies don’t always produce obvious errors or exceptions, but they can cause incorrect behavior that is hard to track down.

There are a few hacks for working around circular dependencies in certain situations, but it’s best to avoid them altogether.

## Conclusion

In this article I’ve gathered the essential information about JavaScript module systems so readers won’t have any gaps in their understanding of how to use them and how they work. I hope I’ve managed that and that you found the article useful. I’d be glad to hear your feedback!

## Useful links

- [The Evolution of Modular JavaScript](https://habr.com/ru/company/yandex/blog/192874/)
- [The Journey of a JavaScript Module](https://habr.com/ru/post/181536/)
- [Understanding (All) JavaScript Module Formats and Tools](https://habr.com/ru/post/501198/)
- [Announcing core Node.js support for ECMAScript modules](https://nodejs.medium.com/announcing-core-node-js-support-for-ecmascript-modules-c5d6dc29b663)
- [ES Modules: A Cartoon Deep-Dive](https://web-standards.ru/articles/es-modules-cartoon-dive/)
- [4 Best Practices to Write Quality JavaScript Modules](https://dmitripavlutin.com/javascript-modules-best-practices/)
- [The ECMAScript Module System Specification](https://tc39.es/ecma262/#sec-modules)
- [What Happens When a Module Is Imported Twice?](https://dmitripavlutin.com/javascript-module-import-twice/)
- [Circular dependencies in JavaScript a.k.a. Coding is not a rock-paper-scissors game](https://medium.com/content-uneditable/circular-dependencies-in-javascript-a-k-a-coding-is-not-a-rock-paper-scissors-game-9c2a9eccd4bc)
