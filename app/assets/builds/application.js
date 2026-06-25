var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/@rails/actioncable/src/adapters.js
var adapters_default;
var init_adapters = __esm({
  "node_modules/@rails/actioncable/src/adapters.js"() {
    adapters_default = {
      logger: typeof console !== "undefined" ? console : void 0,
      WebSocket: typeof WebSocket !== "undefined" ? WebSocket : void 0
    };
  }
});

// node_modules/@rails/actioncable/src/logger.js
var logger_default;
var init_logger = __esm({
  "node_modules/@rails/actioncable/src/logger.js"() {
    init_adapters();
    logger_default = {
      log(...messages) {
        if (this.enabled) {
          messages.push(Date.now());
          adapters_default.logger.log("[ActionCable]", ...messages);
        }
      }
    };
  }
});

// node_modules/@rails/actioncable/src/connection_monitor.js
var now, secondsSince, ConnectionMonitor, connection_monitor_default;
var init_connection_monitor = __esm({
  "node_modules/@rails/actioncable/src/connection_monitor.js"() {
    init_logger();
    now = () => (/* @__PURE__ */ new Date()).getTime();
    secondsSince = (time) => (now() - time) / 1e3;
    ConnectionMonitor = class {
      constructor(connection) {
        this.visibilityDidChange = this.visibilityDidChange.bind(this);
        this.connection = connection;
        this.reconnectAttempts = 0;
      }
      start() {
        if (!this.isRunning()) {
          this.startedAt = now();
          delete this.stoppedAt;
          this.startPolling();
          addEventListener("visibilitychange", this.visibilityDidChange);
          logger_default.log(`ConnectionMonitor started. stale threshold = ${this.constructor.staleThreshold} s`);
        }
      }
      stop() {
        if (this.isRunning()) {
          this.stoppedAt = now();
          this.stopPolling();
          removeEventListener("visibilitychange", this.visibilityDidChange);
          logger_default.log("ConnectionMonitor stopped");
        }
      }
      isRunning() {
        return this.startedAt && !this.stoppedAt;
      }
      recordMessage() {
        this.pingedAt = now();
      }
      recordConnect() {
        this.reconnectAttempts = 0;
        delete this.disconnectedAt;
        logger_default.log("ConnectionMonitor recorded connect");
      }
      recordDisconnect() {
        this.disconnectedAt = now();
        logger_default.log("ConnectionMonitor recorded disconnect");
      }
      // Private
      startPolling() {
        this.stopPolling();
        this.poll();
      }
      stopPolling() {
        clearTimeout(this.pollTimeout);
      }
      poll() {
        this.pollTimeout = setTimeout(
          () => {
            this.reconnectIfStale();
            this.poll();
          },
          this.getPollInterval()
        );
      }
      getPollInterval() {
        const { staleThreshold, reconnectionBackoffRate } = this.constructor;
        const backoff = Math.pow(1 + reconnectionBackoffRate, Math.min(this.reconnectAttempts, 10));
        const jitterMax = this.reconnectAttempts === 0 ? 1 : reconnectionBackoffRate;
        const jitter = jitterMax * Math.random();
        return staleThreshold * 1e3 * backoff * (1 + jitter);
      }
      reconnectIfStale() {
        if (this.connectionIsStale()) {
          logger_default.log(`ConnectionMonitor detected stale connection. reconnectAttempts = ${this.reconnectAttempts}, time stale = ${secondsSince(this.refreshedAt)} s, stale threshold = ${this.constructor.staleThreshold} s`);
          this.reconnectAttempts++;
          if (this.disconnectedRecently()) {
            logger_default.log(`ConnectionMonitor skipping reopening recent disconnect. time disconnected = ${secondsSince(this.disconnectedAt)} s`);
          } else {
            logger_default.log("ConnectionMonitor reopening");
            this.connection.reopen();
          }
        }
      }
      get refreshedAt() {
        return this.pingedAt ? this.pingedAt : this.startedAt;
      }
      connectionIsStale() {
        return secondsSince(this.refreshedAt) > this.constructor.staleThreshold;
      }
      disconnectedRecently() {
        return this.disconnectedAt && secondsSince(this.disconnectedAt) < this.constructor.staleThreshold;
      }
      visibilityDidChange() {
        if (document.visibilityState === "visible") {
          setTimeout(
            () => {
              if (this.connectionIsStale() || !this.connection.isOpen()) {
                logger_default.log(`ConnectionMonitor reopening stale connection on visibilitychange. visibilityState = ${document.visibilityState}`);
                this.connection.reopen();
              }
            },
            200
          );
        }
      }
    };
    ConnectionMonitor.staleThreshold = 6;
    ConnectionMonitor.reconnectionBackoffRate = 0.15;
    connection_monitor_default = ConnectionMonitor;
  }
});

// node_modules/@rails/actioncable/src/internal.js
var internal_default;
var init_internal = __esm({
  "node_modules/@rails/actioncable/src/internal.js"() {
    internal_default = {
      "message_types": {
        "welcome": "welcome",
        "disconnect": "disconnect",
        "ping": "ping",
        "confirmation": "confirm_subscription",
        "rejection": "reject_subscription"
      },
      "disconnect_reasons": {
        "unauthorized": "unauthorized",
        "invalid_request": "invalid_request",
        "server_restart": "server_restart",
        "remote": "remote"
      },
      "default_mount_path": "/cable",
      "protocols": [
        "actioncable-v1-json",
        "actioncable-unsupported"
      ]
    };
  }
});

// node_modules/@rails/actioncable/src/connection.js
var message_types, protocols, supportedProtocols, indexOf, Connection, connection_default;
var init_connection = __esm({
  "node_modules/@rails/actioncable/src/connection.js"() {
    init_adapters();
    init_connection_monitor();
    init_internal();
    init_logger();
    ({ message_types, protocols } = internal_default);
    supportedProtocols = protocols.slice(0, protocols.length - 1);
    indexOf = [].indexOf;
    Connection = class {
      constructor(consumer2) {
        this.open = this.open.bind(this);
        this.consumer = consumer2;
        this.subscriptions = this.consumer.subscriptions;
        this.monitor = new connection_monitor_default(this);
        this.disconnected = true;
      }
      send(data) {
        if (this.isOpen()) {
          this.webSocket.send(JSON.stringify(data));
          return true;
        } else {
          return false;
        }
      }
      open() {
        if (this.isActive()) {
          logger_default.log(`Attempted to open WebSocket, but existing socket is ${this.getState()}`);
          return false;
        } else {
          const socketProtocols = [...protocols, ...this.consumer.subprotocols || []];
          logger_default.log(`Opening WebSocket, current state is ${this.getState()}, subprotocols: ${socketProtocols}`);
          if (this.webSocket) {
            this.uninstallEventHandlers();
          }
          this.webSocket = new adapters_default.WebSocket(this.consumer.url, socketProtocols);
          this.installEventHandlers();
          this.monitor.start();
          return true;
        }
      }
      close({ allowReconnect } = { allowReconnect: true }) {
        if (!allowReconnect) {
          this.monitor.stop();
        }
        if (this.isOpen()) {
          return this.webSocket.close();
        }
      }
      reopen() {
        logger_default.log(`Reopening WebSocket, current state is ${this.getState()}`);
        if (this.isActive()) {
          try {
            return this.close();
          } catch (error2) {
            logger_default.log("Failed to reopen WebSocket", error2);
          } finally {
            logger_default.log(`Reopening WebSocket in ${this.constructor.reopenDelay}ms`);
            setTimeout(this.open, this.constructor.reopenDelay);
          }
        } else {
          return this.open();
        }
      }
      getProtocol() {
        if (this.webSocket) {
          return this.webSocket.protocol;
        }
      }
      isOpen() {
        return this.isState("open");
      }
      isActive() {
        return this.isState("open", "connecting");
      }
      triedToReconnect() {
        return this.monitor.reconnectAttempts > 0;
      }
      // Private
      isProtocolSupported() {
        return indexOf.call(supportedProtocols, this.getProtocol()) >= 0;
      }
      isState(...states) {
        return indexOf.call(states, this.getState()) >= 0;
      }
      getState() {
        if (this.webSocket) {
          for (let state in adapters_default.WebSocket) {
            if (adapters_default.WebSocket[state] === this.webSocket.readyState) {
              return state.toLowerCase();
            }
          }
        }
        return null;
      }
      installEventHandlers() {
        for (let eventName in this.events) {
          const handler = this.events[eventName].bind(this);
          this.webSocket[`on${eventName}`] = handler;
        }
      }
      uninstallEventHandlers() {
        for (let eventName in this.events) {
          this.webSocket[`on${eventName}`] = function() {
          };
        }
      }
    };
    Connection.reopenDelay = 500;
    Connection.prototype.events = {
      message(event) {
        if (!this.isProtocolSupported()) {
          return;
        }
        const { identifier, message, reason, reconnect, type } = JSON.parse(event.data);
        this.monitor.recordMessage();
        switch (type) {
          case message_types.welcome:
            if (this.triedToReconnect()) {
              this.reconnectAttempted = true;
            }
            this.monitor.recordConnect();
            return this.subscriptions.reload();
          case message_types.disconnect:
            logger_default.log(`Disconnecting. Reason: ${reason}`);
            return this.close({ allowReconnect: reconnect });
          case message_types.ping:
            return null;
          case message_types.confirmation:
            this.subscriptions.confirmSubscription(identifier);
            if (this.reconnectAttempted) {
              this.reconnectAttempted = false;
              return this.subscriptions.notify(identifier, "connected", { reconnected: true });
            } else {
              return this.subscriptions.notify(identifier, "connected", { reconnected: false });
            }
          case message_types.rejection:
            return this.subscriptions.reject(identifier);
          default:
            return this.subscriptions.notify(identifier, "received", message);
        }
      },
      open() {
        logger_default.log(`WebSocket onopen event, using '${this.getProtocol()}' subprotocol`);
        this.disconnected = false;
        if (!this.isProtocolSupported()) {
          logger_default.log("Protocol is unsupported. Stopping monitor and disconnecting.");
          return this.close({ allowReconnect: false });
        }
      },
      close(event) {
        logger_default.log("WebSocket onclose event");
        if (this.disconnected) {
          return;
        }
        this.disconnected = true;
        this.monitor.recordDisconnect();
        return this.subscriptions.notifyAll("disconnected", { willAttemptReconnect: this.monitor.isRunning() });
      },
      error() {
        logger_default.log("WebSocket onerror event");
      }
    };
    connection_default = Connection;
  }
});

// node_modules/@rails/actioncable/src/subscription.js
var extend, Subscription;
var init_subscription = __esm({
  "node_modules/@rails/actioncable/src/subscription.js"() {
    extend = function(object, properties) {
      if (properties != null) {
        for (let key in properties) {
          const value = properties[key];
          object[key] = value;
        }
      }
      return object;
    };
    Subscription = class {
      constructor(consumer2, params = {}, mixin) {
        this.consumer = consumer2;
        this.identifier = JSON.stringify(params);
        extend(this, mixin);
      }
      // Perform a channel action with the optional data passed as an attribute
      perform(action, data = {}) {
        data.action = action;
        return this.send(data);
      }
      send(data) {
        return this.consumer.send({ command: "message", identifier: this.identifier, data: JSON.stringify(data) });
      }
      unsubscribe() {
        return this.consumer.subscriptions.remove(this);
      }
    };
  }
});

// node_modules/@rails/actioncable/src/subscription_guarantor.js
var SubscriptionGuarantor, subscription_guarantor_default;
var init_subscription_guarantor = __esm({
  "node_modules/@rails/actioncable/src/subscription_guarantor.js"() {
    init_logger();
    SubscriptionGuarantor = class {
      constructor(subscriptions) {
        this.subscriptions = subscriptions;
        this.pendingSubscriptions = [];
      }
      guarantee(subscription) {
        if (this.pendingSubscriptions.indexOf(subscription) == -1) {
          logger_default.log(`SubscriptionGuarantor guaranteeing ${subscription.identifier}`);
          this.pendingSubscriptions.push(subscription);
        } else {
          logger_default.log(`SubscriptionGuarantor already guaranteeing ${subscription.identifier}`);
        }
        this.startGuaranteeing();
      }
      forget(subscription) {
        logger_default.log(`SubscriptionGuarantor forgetting ${subscription.identifier}`);
        this.pendingSubscriptions = this.pendingSubscriptions.filter((s) => s !== subscription);
      }
      startGuaranteeing() {
        this.stopGuaranteeing();
        this.retrySubscribing();
      }
      stopGuaranteeing() {
        clearTimeout(this.retryTimeout);
      }
      retrySubscribing() {
        this.retryTimeout = setTimeout(
          () => {
            if (this.subscriptions && typeof this.subscriptions.subscribe === "function") {
              this.pendingSubscriptions.map((subscription) => {
                logger_default.log(`SubscriptionGuarantor resubscribing ${subscription.identifier}`);
                this.subscriptions.subscribe(subscription);
              });
            }
          },
          500
        );
      }
    };
    subscription_guarantor_default = SubscriptionGuarantor;
  }
});

// node_modules/@rails/actioncable/src/subscriptions.js
var Subscriptions;
var init_subscriptions = __esm({
  "node_modules/@rails/actioncable/src/subscriptions.js"() {
    init_logger();
    init_subscription();
    init_subscription_guarantor();
    Subscriptions = class {
      constructor(consumer2) {
        this.consumer = consumer2;
        this.guarantor = new subscription_guarantor_default(this);
        this.subscriptions = [];
      }
      create(channelName, mixin) {
        const channel = channelName;
        const params = typeof channel === "object" ? channel : { channel };
        const subscription = new Subscription(this.consumer, params, mixin);
        return this.add(subscription);
      }
      // Private
      add(subscription) {
        this.subscriptions.push(subscription);
        this.consumer.ensureActiveConnection();
        this.notify(subscription, "initialized");
        this.subscribe(subscription);
        return subscription;
      }
      remove(subscription) {
        this.forget(subscription);
        if (!this.findAll(subscription.identifier).length) {
          this.sendCommand(subscription, "unsubscribe");
        }
        return subscription;
      }
      reject(identifier) {
        return this.findAll(identifier).map((subscription) => {
          this.forget(subscription);
          this.notify(subscription, "rejected");
          return subscription;
        });
      }
      forget(subscription) {
        this.guarantor.forget(subscription);
        this.subscriptions = this.subscriptions.filter((s) => s !== subscription);
        return subscription;
      }
      findAll(identifier) {
        return this.subscriptions.filter((s) => s.identifier === identifier);
      }
      reload() {
        return this.subscriptions.map((subscription) => this.subscribe(subscription));
      }
      notifyAll(callbackName, ...args) {
        return this.subscriptions.map((subscription) => this.notify(subscription, callbackName, ...args));
      }
      notify(subscription, callbackName, ...args) {
        let subscriptions;
        if (typeof subscription === "string") {
          subscriptions = this.findAll(subscription);
        } else {
          subscriptions = [subscription];
        }
        return subscriptions.map((subscription2) => typeof subscription2[callbackName] === "function" ? subscription2[callbackName](...args) : void 0);
      }
      subscribe(subscription) {
        if (this.sendCommand(subscription, "subscribe")) {
          this.guarantor.guarantee(subscription);
        }
      }
      confirmSubscription(identifier) {
        logger_default.log(`Subscription confirmed ${identifier}`);
        this.findAll(identifier).map((subscription) => this.guarantor.forget(subscription));
      }
      sendCommand(subscription, command) {
        const { identifier } = subscription;
        return this.consumer.send({ command, identifier });
      }
    };
  }
});

// node_modules/@rails/actioncable/src/consumer.js
function createWebSocketURL(url) {
  if (typeof url === "function") {
    url = url();
  }
  if (url && !/^wss?:/i.test(url)) {
    const a = document.createElement("a");
    a.href = url;
    a.href = a.href;
    a.protocol = a.protocol.replace("http", "ws");
    return a.href;
  } else {
    return url;
  }
}
var Consumer;
var init_consumer = __esm({
  "node_modules/@rails/actioncable/src/consumer.js"() {
    init_connection();
    init_subscriptions();
    Consumer = class {
      constructor(url) {
        this._url = url;
        this.subscriptions = new Subscriptions(this);
        this.connection = new connection_default(this);
        this.subprotocols = [];
      }
      get url() {
        return createWebSocketURL(this._url);
      }
      send(data) {
        return this.connection.send(data);
      }
      connect() {
        return this.connection.open();
      }
      disconnect() {
        return this.connection.close({ allowReconnect: false });
      }
      ensureActiveConnection() {
        if (!this.connection.isActive()) {
          return this.connection.open();
        }
      }
      addSubProtocol(subprotocol) {
        this.subprotocols = [...this.subprotocols, subprotocol];
      }
    };
  }
});

// node_modules/@rails/actioncable/src/index.js
var src_exports = {};
__export(src_exports, {
  Connection: () => connection_default,
  ConnectionMonitor: () => connection_monitor_default,
  Consumer: () => Consumer,
  INTERNAL: () => internal_default,
  Subscription: () => Subscription,
  SubscriptionGuarantor: () => subscription_guarantor_default,
  Subscriptions: () => Subscriptions,
  adapters: () => adapters_default,
  createConsumer: () => createConsumer,
  createWebSocketURL: () => createWebSocketURL,
  getConfig: () => getConfig,
  logger: () => logger_default
});
function createConsumer(url = getConfig("url") || internal_default.default_mount_path) {
  return new Consumer(url);
}
function getConfig(name) {
  const element = document.head.querySelector(`meta[name='action-cable-${name}']`);
  if (element) {
    return element.getAttribute("content");
  }
}
var init_src = __esm({
  "node_modules/@rails/actioncable/src/index.js"() {
    init_adapters();
    init_connection();
    init_connection_monitor();
    init_consumer();
    init_internal();
    init_logger();
    init_subscription();
    init_subscription_guarantor();
    init_subscriptions();
  }
});

// node_modules/pusher-js/dist/web/pusher.js
var require_pusher = __commonJS({
  "node_modules/pusher-js/dist/web/pusher.js"(exports, module) {
    (function webpackUniversalModuleDefinition(root, factory) {
      if (typeof exports === "object" && typeof module === "object")
        module.exports = factory();
      else if (typeof define === "function" && define.amd)
        define([], factory);
      else if (typeof exports === "object")
        exports["Pusher"] = factory();
      else
        root["Pusher"] = factory();
    })(window, function() {
      return (
        /******/
        (function(modules) {
          var installedModules = {};
          function __webpack_require__(moduleId) {
            if (installedModules[moduleId]) {
              return installedModules[moduleId].exports;
            }
            var module2 = installedModules[moduleId] = {
              /******/
              i: moduleId,
              /******/
              l: false,
              /******/
              exports: {}
              /******/
            };
            modules[moduleId].call(module2.exports, module2, module2.exports, __webpack_require__);
            module2.l = true;
            return module2.exports;
          }
          __webpack_require__.m = modules;
          __webpack_require__.c = installedModules;
          __webpack_require__.d = function(exports2, name, getter) {
            if (!__webpack_require__.o(exports2, name)) {
              Object.defineProperty(exports2, name, { enumerable: true, get: getter });
            }
          };
          __webpack_require__.r = function(exports2) {
            if (typeof Symbol !== "undefined" && Symbol.toStringTag) {
              Object.defineProperty(exports2, Symbol.toStringTag, { value: "Module" });
            }
            Object.defineProperty(exports2, "__esModule", { value: true });
          };
          __webpack_require__.t = function(value, mode) {
            if (mode & 1) value = __webpack_require__(value);
            if (mode & 8) return value;
            if (mode & 4 && typeof value === "object" && value && value.__esModule) return value;
            var ns = /* @__PURE__ */ Object.create(null);
            __webpack_require__.r(ns);
            Object.defineProperty(ns, "default", { enumerable: true, value });
            if (mode & 2 && typeof value != "string") for (var key in value) __webpack_require__.d(ns, key, function(key2) {
              return value[key2];
            }.bind(null, key));
            return ns;
          };
          __webpack_require__.n = function(module2) {
            var getter = module2 && module2.__esModule ? (
              /******/
              function getDefault() {
                return module2["default"];
              }
            ) : (
              /******/
              function getModuleExports() {
                return module2;
              }
            );
            __webpack_require__.d(getter, "a", getter);
            return getter;
          };
          __webpack_require__.o = function(object, property) {
            return Object.prototype.hasOwnProperty.call(object, property);
          };
          __webpack_require__.p = "";
          return __webpack_require__(__webpack_require__.s = 2);
        })([
          /* 0 */
          /***/
          (function(module2, exports2, __webpack_require__) {
            "use strict";
            var __extends = this && this.__extends || /* @__PURE__ */ (function() {
              var extendStatics = function(d, b) {
                extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
                  d2.__proto__ = b2;
                } || function(d2, b2) {
                  for (var p in b2) if (b2.hasOwnProperty(p)) d2[p] = b2[p];
                };
                return extendStatics(d, b);
              };
              return function(d, b) {
                extendStatics(d, b);
                function __() {
                  this.constructor = d;
                }
                d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
              };
            })();
            Object.defineProperty(exports2, "__esModule", { value: true });
            var INVALID_BYTE = 256;
            var Coder = (
              /** @class */
              (function() {
                function Coder2(_paddingCharacter) {
                  if (_paddingCharacter === void 0) {
                    _paddingCharacter = "=";
                  }
                  this._paddingCharacter = _paddingCharacter;
                }
                Coder2.prototype.encodedLength = function(length) {
                  if (!this._paddingCharacter) {
                    return (length * 8 + 5) / 6 | 0;
                  }
                  return (length + 2) / 3 * 4 | 0;
                };
                Coder2.prototype.encode = function(data) {
                  var out = "";
                  var i = 0;
                  for (; i < data.length - 2; i += 3) {
                    var c = data[i] << 16 | data[i + 1] << 8 | data[i + 2];
                    out += this._encodeByte(c >>> 3 * 6 & 63);
                    out += this._encodeByte(c >>> 2 * 6 & 63);
                    out += this._encodeByte(c >>> 1 * 6 & 63);
                    out += this._encodeByte(c >>> 0 * 6 & 63);
                  }
                  var left = data.length - i;
                  if (left > 0) {
                    var c = data[i] << 16 | (left === 2 ? data[i + 1] << 8 : 0);
                    out += this._encodeByte(c >>> 3 * 6 & 63);
                    out += this._encodeByte(c >>> 2 * 6 & 63);
                    if (left === 2) {
                      out += this._encodeByte(c >>> 1 * 6 & 63);
                    } else {
                      out += this._paddingCharacter || "";
                    }
                    out += this._paddingCharacter || "";
                  }
                  return out;
                };
                Coder2.prototype.maxDecodedLength = function(length) {
                  if (!this._paddingCharacter) {
                    return (length * 6 + 7) / 8 | 0;
                  }
                  return length / 4 * 3 | 0;
                };
                Coder2.prototype.decodedLength = function(s) {
                  return this.maxDecodedLength(s.length - this._getPaddingLength(s));
                };
                Coder2.prototype.decode = function(s) {
                  if (s.length === 0) {
                    return new Uint8Array(0);
                  }
                  var paddingLength = this._getPaddingLength(s);
                  var length = s.length - paddingLength;
                  var out = new Uint8Array(this.maxDecodedLength(length));
                  var op = 0;
                  var i = 0;
                  var haveBad = 0;
                  var v0 = 0, v1 = 0, v2 = 0, v3 = 0;
                  for (; i < length - 4; i += 4) {
                    v0 = this._decodeChar(s.charCodeAt(i + 0));
                    v1 = this._decodeChar(s.charCodeAt(i + 1));
                    v2 = this._decodeChar(s.charCodeAt(i + 2));
                    v3 = this._decodeChar(s.charCodeAt(i + 3));
                    out[op++] = v0 << 2 | v1 >>> 4;
                    out[op++] = v1 << 4 | v2 >>> 2;
                    out[op++] = v2 << 6 | v3;
                    haveBad |= v0 & INVALID_BYTE;
                    haveBad |= v1 & INVALID_BYTE;
                    haveBad |= v2 & INVALID_BYTE;
                    haveBad |= v3 & INVALID_BYTE;
                  }
                  if (i < length - 1) {
                    v0 = this._decodeChar(s.charCodeAt(i));
                    v1 = this._decodeChar(s.charCodeAt(i + 1));
                    out[op++] = v0 << 2 | v1 >>> 4;
                    haveBad |= v0 & INVALID_BYTE;
                    haveBad |= v1 & INVALID_BYTE;
                  }
                  if (i < length - 2) {
                    v2 = this._decodeChar(s.charCodeAt(i + 2));
                    out[op++] = v1 << 4 | v2 >>> 2;
                    haveBad |= v2 & INVALID_BYTE;
                  }
                  if (i < length - 3) {
                    v3 = this._decodeChar(s.charCodeAt(i + 3));
                    out[op++] = v2 << 6 | v3;
                    haveBad |= v3 & INVALID_BYTE;
                  }
                  if (haveBad !== 0) {
                    throw new Error("Base64Coder: incorrect characters for decoding");
                  }
                  return out;
                };
                Coder2.prototype._encodeByte = function(b) {
                  var result = b;
                  result += 65;
                  result += 25 - b >>> 8 & 0 - 65 - 26 + 97;
                  result += 51 - b >>> 8 & 26 - 97 - 52 + 48;
                  result += 61 - b >>> 8 & 52 - 48 - 62 + 43;
                  result += 62 - b >>> 8 & 62 - 43 - 63 + 47;
                  return String.fromCharCode(result);
                };
                Coder2.prototype._decodeChar = function(c) {
                  var result = INVALID_BYTE;
                  result += (42 - c & c - 44) >>> 8 & -INVALID_BYTE + c - 43 + 62;
                  result += (46 - c & c - 48) >>> 8 & -INVALID_BYTE + c - 47 + 63;
                  result += (47 - c & c - 58) >>> 8 & -INVALID_BYTE + c - 48 + 52;
                  result += (64 - c & c - 91) >>> 8 & -INVALID_BYTE + c - 65 + 0;
                  result += (96 - c & c - 123) >>> 8 & -INVALID_BYTE + c - 97 + 26;
                  return result;
                };
                Coder2.prototype._getPaddingLength = function(s) {
                  var paddingLength = 0;
                  if (this._paddingCharacter) {
                    for (var i = s.length - 1; i >= 0; i--) {
                      if (s[i] !== this._paddingCharacter) {
                        break;
                      }
                      paddingLength++;
                    }
                    if (s.length < 4 || paddingLength > 2) {
                      throw new Error("Base64Coder: incorrect padding");
                    }
                  }
                  return paddingLength;
                };
                return Coder2;
              })()
            );
            exports2.Coder = Coder;
            var stdCoder = new Coder();
            function encode(data) {
              return stdCoder.encode(data);
            }
            exports2.encode = encode;
            function decode(s) {
              return stdCoder.decode(s);
            }
            exports2.decode = decode;
            var URLSafeCoder = (
              /** @class */
              (function(_super) {
                __extends(URLSafeCoder2, _super);
                function URLSafeCoder2() {
                  return _super !== null && _super.apply(this, arguments) || this;
                }
                URLSafeCoder2.prototype._encodeByte = function(b) {
                  var result = b;
                  result += 65;
                  result += 25 - b >>> 8 & 0 - 65 - 26 + 97;
                  result += 51 - b >>> 8 & 26 - 97 - 52 + 48;
                  result += 61 - b >>> 8 & 52 - 48 - 62 + 45;
                  result += 62 - b >>> 8 & 62 - 45 - 63 + 95;
                  return String.fromCharCode(result);
                };
                URLSafeCoder2.prototype._decodeChar = function(c) {
                  var result = INVALID_BYTE;
                  result += (44 - c & c - 46) >>> 8 & -INVALID_BYTE + c - 45 + 62;
                  result += (94 - c & c - 96) >>> 8 & -INVALID_BYTE + c - 95 + 63;
                  result += (47 - c & c - 58) >>> 8 & -INVALID_BYTE + c - 48 + 52;
                  result += (64 - c & c - 91) >>> 8 & -INVALID_BYTE + c - 65 + 0;
                  result += (96 - c & c - 123) >>> 8 & -INVALID_BYTE + c - 97 + 26;
                  return result;
                };
                return URLSafeCoder2;
              })(Coder)
            );
            exports2.URLSafeCoder = URLSafeCoder;
            var urlSafeCoder = new URLSafeCoder();
            function encodeURLSafe(data) {
              return urlSafeCoder.encode(data);
            }
            exports2.encodeURLSafe = encodeURLSafe;
            function decodeURLSafe(s) {
              return urlSafeCoder.decode(s);
            }
            exports2.decodeURLSafe = decodeURLSafe;
            exports2.encodedLength = function(length) {
              return stdCoder.encodedLength(length);
            };
            exports2.maxDecodedLength = function(length) {
              return stdCoder.maxDecodedLength(length);
            };
            exports2.decodedLength = function(s) {
              return stdCoder.decodedLength(s);
            };
          }),
          /* 1 */
          /***/
          (function(module2, exports2, __webpack_require__) {
            "use strict";
            Object.defineProperty(exports2, "__esModule", { value: true });
            var INVALID_UTF16 = "utf8: invalid string";
            var INVALID_UTF8 = "utf8: invalid source encoding";
            function encode(s) {
              var arr = new Uint8Array(encodedLength(s));
              var pos = 0;
              for (var i = 0; i < s.length; i++) {
                var c = s.charCodeAt(i);
                if (c < 128) {
                  arr[pos++] = c;
                } else if (c < 2048) {
                  arr[pos++] = 192 | c >> 6;
                  arr[pos++] = 128 | c & 63;
                } else if (c < 55296) {
                  arr[pos++] = 224 | c >> 12;
                  arr[pos++] = 128 | c >> 6 & 63;
                  arr[pos++] = 128 | c & 63;
                } else {
                  i++;
                  c = (c & 1023) << 10;
                  c |= s.charCodeAt(i) & 1023;
                  c += 65536;
                  arr[pos++] = 240 | c >> 18;
                  arr[pos++] = 128 | c >> 12 & 63;
                  arr[pos++] = 128 | c >> 6 & 63;
                  arr[pos++] = 128 | c & 63;
                }
              }
              return arr;
            }
            exports2.encode = encode;
            function encodedLength(s) {
              var result = 0;
              for (var i = 0; i < s.length; i++) {
                var c = s.charCodeAt(i);
                if (c < 128) {
                  result += 1;
                } else if (c < 2048) {
                  result += 2;
                } else if (c < 55296) {
                  result += 3;
                } else if (c <= 57343) {
                  if (i >= s.length - 1) {
                    throw new Error(INVALID_UTF16);
                  }
                  i++;
                  result += 4;
                } else {
                  throw new Error(INVALID_UTF16);
                }
              }
              return result;
            }
            exports2.encodedLength = encodedLength;
            function decode(arr) {
              var chars = [];
              for (var i = 0; i < arr.length; i++) {
                var b = arr[i];
                if (b & 128) {
                  var min = void 0;
                  if (b < 224) {
                    if (i >= arr.length) {
                      throw new Error(INVALID_UTF8);
                    }
                    var n1 = arr[++i];
                    if ((n1 & 192) !== 128) {
                      throw new Error(INVALID_UTF8);
                    }
                    b = (b & 31) << 6 | n1 & 63;
                    min = 128;
                  } else if (b < 240) {
                    if (i >= arr.length - 1) {
                      throw new Error(INVALID_UTF8);
                    }
                    var n1 = arr[++i];
                    var n2 = arr[++i];
                    if ((n1 & 192) !== 128 || (n2 & 192) !== 128) {
                      throw new Error(INVALID_UTF8);
                    }
                    b = (b & 15) << 12 | (n1 & 63) << 6 | n2 & 63;
                    min = 2048;
                  } else if (b < 248) {
                    if (i >= arr.length - 2) {
                      throw new Error(INVALID_UTF8);
                    }
                    var n1 = arr[++i];
                    var n2 = arr[++i];
                    var n3 = arr[++i];
                    if ((n1 & 192) !== 128 || (n2 & 192) !== 128 || (n3 & 192) !== 128) {
                      throw new Error(INVALID_UTF8);
                    }
                    b = (b & 15) << 18 | (n1 & 63) << 12 | (n2 & 63) << 6 | n3 & 63;
                    min = 65536;
                  } else {
                    throw new Error(INVALID_UTF8);
                  }
                  if (b < min || b >= 55296 && b <= 57343) {
                    throw new Error(INVALID_UTF8);
                  }
                  if (b >= 65536) {
                    if (b > 1114111) {
                      throw new Error(INVALID_UTF8);
                    }
                    b -= 65536;
                    chars.push(String.fromCharCode(55296 | b >> 10));
                    b = 56320 | b & 1023;
                  }
                }
                chars.push(String.fromCharCode(b));
              }
              return chars.join("");
            }
            exports2.decode = decode;
          }),
          /* 2 */
          /***/
          (function(module2, exports2, __webpack_require__) {
            module2.exports = __webpack_require__(3).default;
          }),
          /* 3 */
          /***/
          (function(module2, __webpack_exports__, __webpack_require__) {
            "use strict";
            __webpack_require__.r(__webpack_exports__);
            class ScriptReceiverFactory {
              constructor(prefix2, name) {
                this.lastId = 0;
                this.prefix = prefix2;
                this.name = name;
              }
              create(callback) {
                this.lastId++;
                var number = this.lastId;
                var id = this.prefix + number;
                var name = this.name + "[" + number + "]";
                var called = false;
                var callbackWrapper = function() {
                  if (!called) {
                    callback.apply(null, arguments);
                    called = true;
                  }
                };
                this[number] = callbackWrapper;
                return { number, id, name, callback: callbackWrapper };
              }
              remove(receiver) {
                delete this[receiver.number];
              }
            }
            var ScriptReceivers = new ScriptReceiverFactory("_pusher_script_", "Pusher.ScriptReceivers");
            var Defaults = {
              VERSION: "8.4.0",
              PROTOCOL: 7,
              wsPort: 80,
              wssPort: 443,
              wsPath: "",
              httpHost: "sockjs.pusher.com",
              httpPort: 80,
              httpsPort: 443,
              httpPath: "/pusher",
              stats_host: "stats.pusher.com",
              authEndpoint: "/pusher/auth",
              authTransport: "ajax",
              activityTimeout: 12e4,
              pongTimeout: 3e4,
              unavailableTimeout: 1e4,
              userAuthentication: {
                endpoint: "/pusher/user-auth",
                transport: "ajax"
              },
              channelAuthorization: {
                endpoint: "/pusher/auth",
                transport: "ajax"
              },
              cdn_http: "http://js.pusher.com",
              cdn_https: "https://js.pusher.com",
              dependency_suffix: ""
            };
            var defaults = Defaults;
            class dependency_loader_DependencyLoader {
              constructor(options) {
                this.options = options;
                this.receivers = options.receivers || ScriptReceivers;
                this.loading = {};
              }
              load(name, options, callback) {
                var self = this;
                if (self.loading[name] && self.loading[name].length > 0) {
                  self.loading[name].push(callback);
                } else {
                  self.loading[name] = [callback];
                  var request = runtime.createScriptRequest(self.getPath(name, options));
                  var receiver = self.receivers.create(function(error2) {
                    self.receivers.remove(receiver);
                    if (self.loading[name]) {
                      var callbacks = self.loading[name];
                      delete self.loading[name];
                      var successCallback = function(wasSuccessful) {
                        if (!wasSuccessful) {
                          request.cleanup();
                        }
                      };
                      for (var i = 0; i < callbacks.length; i++) {
                        callbacks[i](error2, successCallback);
                      }
                    }
                  });
                  request.send(receiver);
                }
              }
              getRoot(options) {
                var cdn;
                var protocol = runtime.getDocument().location.protocol;
                if (options && options.useTLS || protocol === "https:") {
                  cdn = this.options.cdn_https;
                } else {
                  cdn = this.options.cdn_http;
                }
                return cdn.replace(/\/*$/, "") + "/" + this.options.version;
              }
              getPath(name, options) {
                return this.getRoot(options) + "/" + name + this.options.suffix + ".js";
              }
            }
            var DependenciesReceivers = new ScriptReceiverFactory("_pusher_dependencies", "Pusher.DependenciesReceivers");
            var Dependencies = new dependency_loader_DependencyLoader({
              cdn_http: defaults.cdn_http,
              cdn_https: defaults.cdn_https,
              version: defaults.VERSION,
              suffix: defaults.dependency_suffix,
              receivers: DependenciesReceivers
            });
            const urlStore = {
              baseUrl: "https://pusher.com",
              urls: {
                authenticationEndpoint: {
                  path: "/docs/channels/server_api/authenticating_users"
                },
                authorizationEndpoint: {
                  path: "/docs/channels/server_api/authorizing-users/"
                },
                javascriptQuickStart: {
                  path: "/docs/javascript_quick_start"
                },
                triggeringClientEvents: {
                  path: "/docs/client_api_guide/client_events#trigger-events"
                },
                encryptedChannelSupport: {
                  fullUrl: "https://github.com/pusher/pusher-js/tree/cc491015371a4bde5743d1c87a0fbac0feb53195#encrypted-channel-support"
                }
              }
            };
            const buildLogSuffix = function(key) {
              const urlPrefix = "See:";
              const urlObj = urlStore.urls[key];
              if (!urlObj)
                return "";
              let url;
              if (urlObj.fullUrl) {
                url = urlObj.fullUrl;
              } else if (urlObj.path) {
                url = urlStore.baseUrl + urlObj.path;
              }
              if (!url)
                return "";
              return `${urlPrefix} ${url}`;
            };
            var url_store = { buildLogSuffix };
            var AuthRequestType;
            (function(AuthRequestType2) {
              AuthRequestType2["UserAuthentication"] = "user-authentication";
              AuthRequestType2["ChannelAuthorization"] = "channel-authorization";
            })(AuthRequestType || (AuthRequestType = {}));
            class BadEventName extends Error {
              constructor(msg) {
                super(msg);
                Object.setPrototypeOf(this, new.target.prototype);
              }
            }
            class BadChannelName extends Error {
              constructor(msg) {
                super(msg);
                Object.setPrototypeOf(this, new.target.prototype);
              }
            }
            class RequestTimedOut extends Error {
              constructor(msg) {
                super(msg);
                Object.setPrototypeOf(this, new.target.prototype);
              }
            }
            class TransportPriorityTooLow extends Error {
              constructor(msg) {
                super(msg);
                Object.setPrototypeOf(this, new.target.prototype);
              }
            }
            class TransportClosed extends Error {
              constructor(msg) {
                super(msg);
                Object.setPrototypeOf(this, new.target.prototype);
              }
            }
            class UnsupportedFeature extends Error {
              constructor(msg) {
                super(msg);
                Object.setPrototypeOf(this, new.target.prototype);
              }
            }
            class UnsupportedTransport extends Error {
              constructor(msg) {
                super(msg);
                Object.setPrototypeOf(this, new.target.prototype);
              }
            }
            class UnsupportedStrategy extends Error {
              constructor(msg) {
                super(msg);
                Object.setPrototypeOf(this, new.target.prototype);
              }
            }
            class HTTPAuthError extends Error {
              constructor(status, msg) {
                super(msg);
                this.status = status;
                Object.setPrototypeOf(this, new.target.prototype);
              }
            }
            const ajax = function(context, query, authOptions, authRequestType, callback) {
              const xhr = runtime.createXHR();
              xhr.open("POST", authOptions.endpoint, true);
              xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
              for (var headerName in authOptions.headers) {
                xhr.setRequestHeader(headerName, authOptions.headers[headerName]);
              }
              if (authOptions.headersProvider != null) {
                let dynamicHeaders = authOptions.headersProvider();
                for (var headerName in dynamicHeaders) {
                  xhr.setRequestHeader(headerName, dynamicHeaders[headerName]);
                }
              }
              xhr.onreadystatechange = function() {
                if (xhr.readyState === 4) {
                  if (xhr.status === 200) {
                    let data;
                    let parsed = false;
                    try {
                      data = JSON.parse(xhr.responseText);
                      parsed = true;
                    } catch (e) {
                      callback(new HTTPAuthError(200, `JSON returned from ${authRequestType.toString()} endpoint was invalid, yet status code was 200. Data was: ${xhr.responseText}`), null);
                    }
                    if (parsed) {
                      callback(null, data);
                    }
                  } else {
                    let suffix = "";
                    switch (authRequestType) {
                      case AuthRequestType.UserAuthentication:
                        suffix = url_store.buildLogSuffix("authenticationEndpoint");
                        break;
                      case AuthRequestType.ChannelAuthorization:
                        suffix = `Clients must be authorized to join private or presence channels. ${url_store.buildLogSuffix("authorizationEndpoint")}`;
                        break;
                    }
                    callback(new HTTPAuthError(xhr.status, `Unable to retrieve auth string from ${authRequestType.toString()} endpoint - received status: ${xhr.status} from ${authOptions.endpoint}. ${suffix}`), null);
                  }
                }
              };
              xhr.send(query);
              return xhr;
            };
            var xhr_auth = ajax;
            function encode(s) {
              return btoa(utob(s));
            }
            var fromCharCode = String.fromCharCode;
            var b64chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
            var b64tab = {};
            for (var base64_i = 0, l = b64chars.length; base64_i < l; base64_i++) {
              b64tab[b64chars.charAt(base64_i)] = base64_i;
            }
            var cb_utob = function(c) {
              var cc = c.charCodeAt(0);
              return cc < 128 ? c : cc < 2048 ? fromCharCode(192 | cc >>> 6) + fromCharCode(128 | cc & 63) : fromCharCode(224 | cc >>> 12 & 15) + fromCharCode(128 | cc >>> 6 & 63) + fromCharCode(128 | cc & 63);
            };
            var utob = function(u) {
              return u.replace(/[^\x00-\x7F]/g, cb_utob);
            };
            var cb_encode = function(ccc) {
              var padlen = [0, 2, 1][ccc.length % 3];
              var ord = ccc.charCodeAt(0) << 16 | (ccc.length > 1 ? ccc.charCodeAt(1) : 0) << 8 | (ccc.length > 2 ? ccc.charCodeAt(2) : 0);
              var chars = [
                b64chars.charAt(ord >>> 18),
                b64chars.charAt(ord >>> 12 & 63),
                padlen >= 2 ? "=" : b64chars.charAt(ord >>> 6 & 63),
                padlen >= 1 ? "=" : b64chars.charAt(ord & 63)
              ];
              return chars.join("");
            };
            var btoa = window.btoa || function(b) {
              return b.replace(/[\s\S]{1,3}/g, cb_encode);
            };
            class Timer {
              constructor(set, clear, delay, callback) {
                this.clear = clear;
                this.timer = set(() => {
                  if (this.timer) {
                    this.timer = callback(this.timer);
                  }
                }, delay);
              }
              isRunning() {
                return this.timer !== null;
              }
              ensureAborted() {
                if (this.timer) {
                  this.clear(this.timer);
                  this.timer = null;
                }
              }
            }
            var abstract_timer = Timer;
            function timers_clearTimeout(timer) {
              window.clearTimeout(timer);
            }
            function timers_clearInterval(timer) {
              window.clearInterval(timer);
            }
            class timers_OneOffTimer extends abstract_timer {
              constructor(delay, callback) {
                super(setTimeout, timers_clearTimeout, delay, function(timer) {
                  callback();
                  return null;
                });
              }
            }
            class timers_PeriodicTimer extends abstract_timer {
              constructor(delay, callback) {
                super(setInterval, timers_clearInterval, delay, function(timer) {
                  callback();
                  return timer;
                });
              }
            }
            var Util = {
              now() {
                if (Date.now) {
                  return Date.now();
                } else {
                  return (/* @__PURE__ */ new Date()).valueOf();
                }
              },
              defer(callback) {
                return new timers_OneOffTimer(0, callback);
              },
              method(name, ...args) {
                var boundArguments = Array.prototype.slice.call(arguments, 1);
                return function(object) {
                  return object[name].apply(object, boundArguments.concat(arguments));
                };
              }
            };
            var util = Util;
            function extend3(target, ...sources) {
              for (var i = 0; i < sources.length; i++) {
                var extensions = sources[i];
                for (var property in extensions) {
                  if (extensions[property] && extensions[property].constructor && extensions[property].constructor === Object) {
                    target[property] = extend3(target[property] || {}, extensions[property]);
                  } else {
                    target[property] = extensions[property];
                  }
                }
              }
              return target;
            }
            function stringify() {
              var m = ["Pusher"];
              for (var i = 0; i < arguments.length; i++) {
                if (typeof arguments[i] === "string") {
                  m.push(arguments[i]);
                } else {
                  m.push(safeJSONStringify(arguments[i]));
                }
              }
              return m.join(" : ");
            }
            function arrayIndexOf(array, item) {
              var nativeIndexOf = Array.prototype.indexOf;
              if (array === null) {
                return -1;
              }
              if (nativeIndexOf && array.indexOf === nativeIndexOf) {
                return array.indexOf(item);
              }
              for (var i = 0, l2 = array.length; i < l2; i++) {
                if (array[i] === item) {
                  return i;
                }
              }
              return -1;
            }
            function objectApply(object, f) {
              for (var key in object) {
                if (Object.prototype.hasOwnProperty.call(object, key)) {
                  f(object[key], key, object);
                }
              }
            }
            function keys(object) {
              var keys2 = [];
              objectApply(object, function(_, key) {
                keys2.push(key);
              });
              return keys2;
            }
            function values(object) {
              var values2 = [];
              objectApply(object, function(value) {
                values2.push(value);
              });
              return values2;
            }
            function apply(array, f, context) {
              for (var i = 0; i < array.length; i++) {
                f.call(context || window, array[i], i, array);
              }
            }
            function map(array, f) {
              var result = [];
              for (var i = 0; i < array.length; i++) {
                result.push(f(array[i], i, array, result));
              }
              return result;
            }
            function mapObject(object, f) {
              var result = {};
              objectApply(object, function(value, key) {
                result[key] = f(value);
              });
              return result;
            }
            function filter(array, test) {
              test = test || function(value) {
                return !!value;
              };
              var result = [];
              for (var i = 0; i < array.length; i++) {
                if (test(array[i], i, array, result)) {
                  result.push(array[i]);
                }
              }
              return result;
            }
            function filterObject(object, test) {
              var result = {};
              objectApply(object, function(value, key) {
                if (test && test(value, key, object, result) || Boolean(value)) {
                  result[key] = value;
                }
              });
              return result;
            }
            function flatten(object) {
              var result = [];
              objectApply(object, function(value, key) {
                result.push([key, value]);
              });
              return result;
            }
            function any(array, test) {
              for (var i = 0; i < array.length; i++) {
                if (test(array[i], i, array)) {
                  return true;
                }
              }
              return false;
            }
            function collections_all(array, test) {
              for (var i = 0; i < array.length; i++) {
                if (!test(array[i], i, array)) {
                  return false;
                }
              }
              return true;
            }
            function encodeParamsObject(data) {
              return mapObject(data, function(value) {
                if (typeof value === "object") {
                  value = safeJSONStringify(value);
                }
                return encodeURIComponent(encode(value.toString()));
              });
            }
            function buildQueryString(data) {
              var params = filterObject(data, function(value) {
                return value !== void 0;
              });
              var query = map(flatten(encodeParamsObject(params)), util.method("join", "=")).join("&");
              return query;
            }
            function decycleObject(object) {
              var objects = [], paths = [];
              return (function derez(value, path) {
                var i, name, nu;
                switch (typeof value) {
                  case "object":
                    if (!value) {
                      return null;
                    }
                    for (i = 0; i < objects.length; i += 1) {
                      if (objects[i] === value) {
                        return { $ref: paths[i] };
                      }
                    }
                    objects.push(value);
                    paths.push(path);
                    if (Object.prototype.toString.apply(value) === "[object Array]") {
                      nu = [];
                      for (i = 0; i < value.length; i += 1) {
                        nu[i] = derez(value[i], path + "[" + i + "]");
                      }
                    } else {
                      nu = {};
                      for (name in value) {
                        if (Object.prototype.hasOwnProperty.call(value, name)) {
                          nu[name] = derez(value[name], path + "[" + JSON.stringify(name) + "]");
                        }
                      }
                    }
                    return nu;
                  case "number":
                  case "string":
                  case "boolean":
                    return value;
                }
              })(object, "$");
            }
            function safeJSONStringify(source) {
              try {
                return JSON.stringify(source);
              } catch (e) {
                return JSON.stringify(decycleObject(source));
              }
            }
            class logger_Logger {
              constructor() {
                this.globalLog = (message) => {
                  if (window.console && window.console.log) {
                    window.console.log(message);
                  }
                };
              }
              debug(...args) {
                this.log(this.globalLog, args);
              }
              warn(...args) {
                this.log(this.globalLogWarn, args);
              }
              error(...args) {
                this.log(this.globalLogError, args);
              }
              globalLogWarn(message) {
                if (window.console && window.console.warn) {
                  window.console.warn(message);
                } else {
                  this.globalLog(message);
                }
              }
              globalLogError(message) {
                if (window.console && window.console.error) {
                  window.console.error(message);
                } else {
                  this.globalLogWarn(message);
                }
              }
              log(defaultLoggingFunction, ...args) {
                var message = stringify.apply(this, arguments);
                if (core_pusher.log) {
                  core_pusher.log(message);
                } else if (core_pusher.logToConsole) {
                  const log = defaultLoggingFunction.bind(this);
                  log(message);
                }
              }
            }
            var logger = new logger_Logger();
            var jsonp = function(context, query, authOptions, authRequestType, callback) {
              if (authOptions.headers !== void 0 || authOptions.headersProvider != null) {
                logger.warn(`To send headers with the ${authRequestType.toString()} request, you must use AJAX, rather than JSONP.`);
              }
              var callbackName = context.nextAuthCallbackID.toString();
              context.nextAuthCallbackID++;
              var document2 = context.getDocument();
              var script = document2.createElement("script");
              context.auth_callbacks[callbackName] = function(data) {
                callback(null, data);
              };
              var callback_name = "Pusher.auth_callbacks['" + callbackName + "']";
              script.src = authOptions.endpoint + "?callback=" + encodeURIComponent(callback_name) + "&" + query;
              var head = document2.getElementsByTagName("head")[0] || document2.documentElement;
              head.insertBefore(script, head.firstChild);
            };
            var jsonp_auth = jsonp;
            class ScriptRequest {
              constructor(src) {
                this.src = src;
              }
              send(receiver) {
                var self = this;
                var errorString = "Error loading " + self.src;
                self.script = document.createElement("script");
                self.script.id = receiver.id;
                self.script.src = self.src;
                self.script.type = "text/javascript";
                self.script.charset = "UTF-8";
                if (self.script.addEventListener) {
                  self.script.onerror = function() {
                    receiver.callback(errorString);
                  };
                  self.script.onload = function() {
                    receiver.callback(null);
                  };
                } else {
                  self.script.onreadystatechange = function() {
                    if (self.script.readyState === "loaded" || self.script.readyState === "complete") {
                      receiver.callback(null);
                    }
                  };
                }
                if (self.script.async === void 0 && document.attachEvent && /opera/i.test(navigator.userAgent)) {
                  self.errorScript = document.createElement("script");
                  self.errorScript.id = receiver.id + "_error";
                  self.errorScript.text = receiver.name + "('" + errorString + "');";
                  self.script.async = self.errorScript.async = false;
                } else {
                  self.script.async = true;
                }
                var head = document.getElementsByTagName("head")[0];
                head.insertBefore(self.script, head.firstChild);
                if (self.errorScript) {
                  head.insertBefore(self.errorScript, self.script.nextSibling);
                }
              }
              cleanup() {
                if (this.script) {
                  this.script.onload = this.script.onerror = null;
                  this.script.onreadystatechange = null;
                }
                if (this.script && this.script.parentNode) {
                  this.script.parentNode.removeChild(this.script);
                }
                if (this.errorScript && this.errorScript.parentNode) {
                  this.errorScript.parentNode.removeChild(this.errorScript);
                }
                this.script = null;
                this.errorScript = null;
              }
            }
            class jsonp_request_JSONPRequest {
              constructor(url, data) {
                this.url = url;
                this.data = data;
              }
              send(receiver) {
                if (this.request) {
                  return;
                }
                var query = buildQueryString(this.data);
                var url = this.url + "/" + receiver.number + "?" + query;
                this.request = runtime.createScriptRequest(url);
                this.request.send(receiver);
              }
              cleanup() {
                if (this.request) {
                  this.request.cleanup();
                }
              }
            }
            var getAgent = function(sender, useTLS) {
              return function(data, callback) {
                var scheme = "http" + (useTLS ? "s" : "") + "://";
                var url = scheme + (sender.host || sender.options.host) + sender.options.path;
                var request = runtime.createJSONPRequest(url, data);
                var receiver = runtime.ScriptReceivers.create(function(error2, result) {
                  ScriptReceivers.remove(receiver);
                  request.cleanup();
                  if (result && result.host) {
                    sender.host = result.host;
                  }
                  if (callback) {
                    callback(error2, result);
                  }
                });
                request.send(receiver);
              };
            };
            var jsonp_timeline_jsonp = {
              name: "jsonp",
              getAgent
            };
            var jsonp_timeline = jsonp_timeline_jsonp;
            function getGenericURL(baseScheme, params, path) {
              var scheme = baseScheme + (params.useTLS ? "s" : "");
              var host = params.useTLS ? params.hostTLS : params.hostNonTLS;
              return scheme + "://" + host + path;
            }
            function getGenericPath(key, queryString) {
              var path = "/app/" + key;
              var query = "?protocol=" + defaults.PROTOCOL + "&client=js&version=" + defaults.VERSION + (queryString ? "&" + queryString : "");
              return path + query;
            }
            var ws = {
              getInitial: function(key, params) {
                var path = (params.httpPath || "") + getGenericPath(key, "flash=false");
                return getGenericURL("ws", params, path);
              }
            };
            var http = {
              getInitial: function(key, params) {
                var path = (params.httpPath || "/pusher") + getGenericPath(key);
                return getGenericURL("http", params, path);
              }
            };
            var sockjs = {
              getInitial: function(key, params) {
                return getGenericURL("http", params, params.httpPath || "/pusher");
              },
              getPath: function(key, params) {
                return getGenericPath(key);
              }
            };
            class callback_registry_CallbackRegistry {
              constructor() {
                this._callbacks = {};
              }
              get(name) {
                return this._callbacks[prefix(name)];
              }
              add(name, callback, context) {
                var prefixedEventName = prefix(name);
                this._callbacks[prefixedEventName] = this._callbacks[prefixedEventName] || [];
                this._callbacks[prefixedEventName].push({
                  fn: callback,
                  context
                });
              }
              remove(name, callback, context) {
                if (!name && !callback && !context) {
                  this._callbacks = {};
                  return;
                }
                var names = name ? [prefix(name)] : keys(this._callbacks);
                if (callback || context) {
                  this.removeCallback(names, callback, context);
                } else {
                  this.removeAllCallbacks(names);
                }
              }
              removeCallback(names, callback, context) {
                apply(names, function(name) {
                  this._callbacks[name] = filter(this._callbacks[name] || [], function(binding) {
                    return callback && callback !== binding.fn || context && context !== binding.context;
                  });
                  if (this._callbacks[name].length === 0) {
                    delete this._callbacks[name];
                  }
                }, this);
              }
              removeAllCallbacks(names) {
                apply(names, function(name) {
                  delete this._callbacks[name];
                }, this);
              }
            }
            function prefix(name) {
              return "_" + name;
            }
            class dispatcher_Dispatcher {
              constructor(failThrough) {
                this.callbacks = new callback_registry_CallbackRegistry();
                this.global_callbacks = [];
                this.failThrough = failThrough;
              }
              bind(eventName, callback, context) {
                this.callbacks.add(eventName, callback, context);
                return this;
              }
              bind_global(callback) {
                this.global_callbacks.push(callback);
                return this;
              }
              unbind(eventName, callback, context) {
                this.callbacks.remove(eventName, callback, context);
                return this;
              }
              unbind_global(callback) {
                if (!callback) {
                  this.global_callbacks = [];
                  return this;
                }
                this.global_callbacks = filter(this.global_callbacks || [], (c) => c !== callback);
                return this;
              }
              unbind_all() {
                this.unbind();
                this.unbind_global();
                return this;
              }
              emit(eventName, data, metadata) {
                for (var i = 0; i < this.global_callbacks.length; i++) {
                  this.global_callbacks[i](eventName, data);
                }
                var callbacks = this.callbacks.get(eventName);
                var args = [];
                if (metadata) {
                  args.push(data, metadata);
                } else if (data) {
                  args.push(data);
                }
                if (callbacks && callbacks.length > 0) {
                  for (var i = 0; i < callbacks.length; i++) {
                    callbacks[i].fn.apply(callbacks[i].context || window, args);
                  }
                } else if (this.failThrough) {
                  this.failThrough(eventName, data);
                }
                return this;
              }
            }
            class transport_connection_TransportConnection extends dispatcher_Dispatcher {
              constructor(hooks, name, priority, key, options) {
                super();
                this.initialize = runtime.transportConnectionInitializer;
                this.hooks = hooks;
                this.name = name;
                this.priority = priority;
                this.key = key;
                this.options = options;
                this.state = "new";
                this.timeline = options.timeline;
                this.activityTimeout = options.activityTimeout;
                this.id = this.timeline.generateUniqueID();
              }
              handlesActivityChecks() {
                return Boolean(this.hooks.handlesActivityChecks);
              }
              supportsPing() {
                return Boolean(this.hooks.supportsPing);
              }
              connect() {
                if (this.socket || this.state !== "initialized") {
                  return false;
                }
                var url = this.hooks.urls.getInitial(this.key, this.options);
                try {
                  this.socket = this.hooks.getSocket(url, this.options);
                } catch (e) {
                  util.defer(() => {
                    this.onError(e);
                    this.changeState("closed");
                  });
                  return false;
                }
                this.bindListeners();
                logger.debug("Connecting", { transport: this.name, url });
                this.changeState("connecting");
                return true;
              }
              close() {
                if (this.socket) {
                  this.socket.close();
                  return true;
                } else {
                  return false;
                }
              }
              send(data) {
                if (this.state === "open") {
                  util.defer(() => {
                    if (this.socket) {
                      this.socket.send(data);
                    }
                  });
                  return true;
                } else {
                  return false;
                }
              }
              ping() {
                if (this.state === "open" && this.supportsPing()) {
                  this.socket.ping();
                }
              }
              onOpen() {
                if (this.hooks.beforeOpen) {
                  this.hooks.beforeOpen(this.socket, this.hooks.urls.getPath(this.key, this.options));
                }
                this.changeState("open");
                this.socket.onopen = void 0;
              }
              onError(error2) {
                this.emit("error", { type: "WebSocketError", error: error2 });
                this.timeline.error(this.buildTimelineMessage({ error: error2.toString() }));
              }
              onClose(closeEvent) {
                if (closeEvent) {
                  this.changeState("closed", {
                    code: closeEvent.code,
                    reason: closeEvent.reason,
                    wasClean: closeEvent.wasClean
                  });
                } else {
                  this.changeState("closed");
                }
                this.unbindListeners();
                this.socket = void 0;
              }
              onMessage(message) {
                this.emit("message", message);
              }
              onActivity() {
                this.emit("activity");
              }
              bindListeners() {
                this.socket.onopen = () => {
                  this.onOpen();
                };
                this.socket.onerror = (error2) => {
                  this.onError(error2);
                };
                this.socket.onclose = (closeEvent) => {
                  this.onClose(closeEvent);
                };
                this.socket.onmessage = (message) => {
                  this.onMessage(message);
                };
                if (this.supportsPing()) {
                  this.socket.onactivity = () => {
                    this.onActivity();
                  };
                }
              }
              unbindListeners() {
                if (this.socket) {
                  this.socket.onopen = void 0;
                  this.socket.onerror = void 0;
                  this.socket.onclose = void 0;
                  this.socket.onmessage = void 0;
                  if (this.supportsPing()) {
                    this.socket.onactivity = void 0;
                  }
                }
              }
              changeState(state2, params) {
                this.state = state2;
                this.timeline.info(this.buildTimelineMessage({
                  state: state2,
                  params
                }));
                this.emit(state2, params);
              }
              buildTimelineMessage(message) {
                return extend3({ cid: this.id }, message);
              }
            }
            class transport_Transport {
              constructor(hooks) {
                this.hooks = hooks;
              }
              isSupported(environment) {
                return this.hooks.isSupported(environment);
              }
              createConnection(name, priority, key, options) {
                return new transport_connection_TransportConnection(this.hooks, name, priority, key, options);
              }
            }
            var WSTransport = new transport_Transport({
              urls: ws,
              handlesActivityChecks: false,
              supportsPing: false,
              isInitialized: function() {
                return Boolean(runtime.getWebSocketAPI());
              },
              isSupported: function() {
                return Boolean(runtime.getWebSocketAPI());
              },
              getSocket: function(url) {
                return runtime.createWebSocket(url);
              }
            });
            var httpConfiguration = {
              urls: http,
              handlesActivityChecks: false,
              supportsPing: true,
              isInitialized: function() {
                return true;
              }
            };
            var streamingConfiguration = extend3({
              getSocket: function(url) {
                return runtime.HTTPFactory.createStreamingSocket(url);
              }
            }, httpConfiguration);
            var pollingConfiguration = extend3({
              getSocket: function(url) {
                return runtime.HTTPFactory.createPollingSocket(url);
              }
            }, httpConfiguration);
            var xhrConfiguration = {
              isSupported: function() {
                return runtime.isXHRSupported();
              }
            };
            var XHRStreamingTransport = new transport_Transport(extend3({}, streamingConfiguration, xhrConfiguration));
            var XHRPollingTransport = new transport_Transport(extend3({}, pollingConfiguration, xhrConfiguration));
            var Transports = {
              ws: WSTransport,
              xhr_streaming: XHRStreamingTransport,
              xhr_polling: XHRPollingTransport
            };
            var transports = Transports;
            var SockJSTransport = new transport_Transport({
              file: "sockjs",
              urls: sockjs,
              handlesActivityChecks: true,
              supportsPing: false,
              isSupported: function() {
                return true;
              },
              isInitialized: function() {
                return window.SockJS !== void 0;
              },
              getSocket: function(url, options) {
                return new window.SockJS(url, null, {
                  js_path: Dependencies.getPath("sockjs", {
                    useTLS: options.useTLS
                  }),
                  ignore_null_origin: options.ignoreNullOrigin
                });
              },
              beforeOpen: function(socket, path) {
                socket.send(JSON.stringify({
                  path
                }));
              }
            });
            var xdrConfiguration = {
              isSupported: function(environment) {
                var yes = runtime.isXDRSupported(environment.useTLS);
                return yes;
              }
            };
            var XDRStreamingTransport = new transport_Transport(extend3({}, streamingConfiguration, xdrConfiguration));
            var XDRPollingTransport = new transport_Transport(extend3({}, pollingConfiguration, xdrConfiguration));
            transports.xdr_streaming = XDRStreamingTransport;
            transports.xdr_polling = XDRPollingTransport;
            transports.sockjs = SockJSTransport;
            var transports_transports = transports;
            class net_info_NetInfo extends dispatcher_Dispatcher {
              constructor() {
                super();
                var self = this;
                if (window.addEventListener !== void 0) {
                  window.addEventListener("online", function() {
                    self.emit("online");
                  }, false);
                  window.addEventListener("offline", function() {
                    self.emit("offline");
                  }, false);
                }
              }
              isOnline() {
                if (window.navigator.onLine === void 0) {
                  return true;
                } else {
                  return window.navigator.onLine;
                }
              }
            }
            var net_info_Network = new net_info_NetInfo();
            class assistant_to_the_transport_manager_AssistantToTheTransportManager {
              constructor(manager, transport, options) {
                this.manager = manager;
                this.transport = transport;
                this.minPingDelay = options.minPingDelay;
                this.maxPingDelay = options.maxPingDelay;
                this.pingDelay = void 0;
              }
              createConnection(name, priority, key, options) {
                options = extend3({}, options, {
                  activityTimeout: this.pingDelay
                });
                var connection = this.transport.createConnection(name, priority, key, options);
                var openTimestamp = null;
                var onOpen = function() {
                  connection.unbind("open", onOpen);
                  connection.bind("closed", onClosed);
                  openTimestamp = util.now();
                };
                var onClosed = (closeEvent) => {
                  connection.unbind("closed", onClosed);
                  if (closeEvent.code === 1002 || closeEvent.code === 1003) {
                    this.manager.reportDeath();
                  } else if (!closeEvent.wasClean && openTimestamp) {
                    var lifespan = util.now() - openTimestamp;
                    if (lifespan < 2 * this.maxPingDelay) {
                      this.manager.reportDeath();
                      this.pingDelay = Math.max(lifespan / 2, this.minPingDelay);
                    }
                  }
                };
                connection.bind("open", onOpen);
                return connection;
              }
              isSupported(environment) {
                return this.manager.isAlive() && this.transport.isSupported(environment);
              }
            }
            const Protocol = {
              decodeMessage: function(messageEvent) {
                try {
                  var messageData = JSON.parse(messageEvent.data);
                  var pusherEventData = messageData.data;
                  if (typeof pusherEventData === "string") {
                    try {
                      pusherEventData = JSON.parse(messageData.data);
                    } catch (e) {
                    }
                  }
                  var pusherEvent = {
                    event: messageData.event,
                    channel: messageData.channel,
                    data: pusherEventData
                  };
                  if (messageData.user_id) {
                    pusherEvent.user_id = messageData.user_id;
                  }
                  return pusherEvent;
                } catch (e) {
                  throw { type: "MessageParseError", error: e, data: messageEvent.data };
                }
              },
              encodeMessage: function(event) {
                return JSON.stringify(event);
              },
              processHandshake: function(messageEvent) {
                var message = Protocol.decodeMessage(messageEvent);
                if (message.event === "pusher:connection_established") {
                  if (!message.data.activity_timeout) {
                    throw "No activity timeout specified in handshake";
                  }
                  return {
                    action: "connected",
                    id: message.data.socket_id,
                    activityTimeout: message.data.activity_timeout * 1e3
                  };
                } else if (message.event === "pusher:error") {
                  return {
                    action: this.getCloseAction(message.data),
                    error: this.getCloseError(message.data)
                  };
                } else {
                  throw "Invalid handshake";
                }
              },
              getCloseAction: function(closeEvent) {
                if (closeEvent.code < 4e3) {
                  if (closeEvent.code >= 1002 && closeEvent.code <= 1004) {
                    return "backoff";
                  } else {
                    return null;
                  }
                } else if (closeEvent.code === 4e3) {
                  return "tls_only";
                } else if (closeEvent.code < 4100) {
                  return "refused";
                } else if (closeEvent.code < 4200) {
                  return "backoff";
                } else if (closeEvent.code < 4300) {
                  return "retry";
                } else {
                  return "refused";
                }
              },
              getCloseError: function(closeEvent) {
                if (closeEvent.code !== 1e3 && closeEvent.code !== 1001) {
                  return {
                    type: "PusherError",
                    data: {
                      code: closeEvent.code,
                      message: closeEvent.reason || closeEvent.message
                    }
                  };
                } else {
                  return null;
                }
              }
            };
            var protocol_protocol = Protocol;
            class connection_Connection extends dispatcher_Dispatcher {
              constructor(id, transport) {
                super();
                this.id = id;
                this.transport = transport;
                this.activityTimeout = transport.activityTimeout;
                this.bindListeners();
              }
              handlesActivityChecks() {
                return this.transport.handlesActivityChecks();
              }
              send(data) {
                return this.transport.send(data);
              }
              send_event(name, data, channel) {
                var event = { event: name, data };
                if (channel) {
                  event.channel = channel;
                }
                logger.debug("Event sent", event);
                return this.send(protocol_protocol.encodeMessage(event));
              }
              ping() {
                if (this.transport.supportsPing()) {
                  this.transport.ping();
                } else {
                  this.send_event("pusher:ping", {});
                }
              }
              close() {
                this.transport.close();
              }
              bindListeners() {
                var listeners = {
                  message: (messageEvent) => {
                    var pusherEvent;
                    try {
                      pusherEvent = protocol_protocol.decodeMessage(messageEvent);
                    } catch (e) {
                      this.emit("error", {
                        type: "MessageParseError",
                        error: e,
                        data: messageEvent.data
                      });
                    }
                    if (pusherEvent !== void 0) {
                      logger.debug("Event recd", pusherEvent);
                      switch (pusherEvent.event) {
                        case "pusher:error":
                          this.emit("error", {
                            type: "PusherError",
                            data: pusherEvent.data
                          });
                          break;
                        case "pusher:ping":
                          this.emit("ping");
                          break;
                        case "pusher:pong":
                          this.emit("pong");
                          break;
                      }
                      this.emit("message", pusherEvent);
                    }
                  },
                  activity: () => {
                    this.emit("activity");
                  },
                  error: (error2) => {
                    this.emit("error", error2);
                  },
                  closed: (closeEvent) => {
                    unbindListeners();
                    if (closeEvent && closeEvent.code) {
                      this.handleCloseEvent(closeEvent);
                    }
                    this.transport = null;
                    this.emit("closed");
                  }
                };
                var unbindListeners = () => {
                  objectApply(listeners, (listener, event) => {
                    this.transport.unbind(event, listener);
                  });
                };
                objectApply(listeners, (listener, event) => {
                  this.transport.bind(event, listener);
                });
              }
              handleCloseEvent(closeEvent) {
                var action = protocol_protocol.getCloseAction(closeEvent);
                var error2 = protocol_protocol.getCloseError(closeEvent);
                if (error2) {
                  this.emit("error", error2);
                }
                if (action) {
                  this.emit(action, { action, error: error2 });
                }
              }
            }
            class handshake_Handshake {
              constructor(transport, callback) {
                this.transport = transport;
                this.callback = callback;
                this.bindListeners();
              }
              close() {
                this.unbindListeners();
                this.transport.close();
              }
              bindListeners() {
                this.onMessage = (m) => {
                  this.unbindListeners();
                  var result;
                  try {
                    result = protocol_protocol.processHandshake(m);
                  } catch (e) {
                    this.finish("error", { error: e });
                    this.transport.close();
                    return;
                  }
                  if (result.action === "connected") {
                    this.finish("connected", {
                      connection: new connection_Connection(result.id, this.transport),
                      activityTimeout: result.activityTimeout
                    });
                  } else {
                    this.finish(result.action, { error: result.error });
                    this.transport.close();
                  }
                };
                this.onClosed = (closeEvent) => {
                  this.unbindListeners();
                  var action = protocol_protocol.getCloseAction(closeEvent) || "backoff";
                  var error2 = protocol_protocol.getCloseError(closeEvent);
                  this.finish(action, { error: error2 });
                };
                this.transport.bind("message", this.onMessage);
                this.transport.bind("closed", this.onClosed);
              }
              unbindListeners() {
                this.transport.unbind("message", this.onMessage);
                this.transport.unbind("closed", this.onClosed);
              }
              finish(action, params) {
                this.callback(extend3({ transport: this.transport, action }, params));
              }
            }
            class timeline_sender_TimelineSender {
              constructor(timeline, options) {
                this.timeline = timeline;
                this.options = options || {};
              }
              send(useTLS, callback) {
                if (this.timeline.isEmpty()) {
                  return;
                }
                this.timeline.send(runtime.TimelineTransport.getAgent(this, useTLS), callback);
              }
            }
            class channel_Channel extends dispatcher_Dispatcher {
              constructor(name, pusher) {
                super(function(event, data) {
                  logger.debug("No callbacks on " + name + " for " + event);
                });
                this.name = name;
                this.pusher = pusher;
                this.subscribed = false;
                this.subscriptionPending = false;
                this.subscriptionCancelled = false;
              }
              authorize(socketId, callback) {
                return callback(null, { auth: "" });
              }
              trigger(event, data) {
                if (event.indexOf("client-") !== 0) {
                  throw new BadEventName("Event '" + event + "' does not start with 'client-'");
                }
                if (!this.subscribed) {
                  var suffix = url_store.buildLogSuffix("triggeringClientEvents");
                  logger.warn(`Client event triggered before channel 'subscription_succeeded' event . ${suffix}`);
                }
                return this.pusher.send_event(event, data, this.name);
              }
              disconnect() {
                this.subscribed = false;
                this.subscriptionPending = false;
              }
              handleEvent(event) {
                var eventName = event.event;
                var data = event.data;
                if (eventName === "pusher_internal:subscription_succeeded") {
                  this.handleSubscriptionSucceededEvent(event);
                } else if (eventName === "pusher_internal:subscription_count") {
                  this.handleSubscriptionCountEvent(event);
                } else if (eventName.indexOf("pusher_internal:") !== 0) {
                  var metadata = {};
                  this.emit(eventName, data, metadata);
                }
              }
              handleSubscriptionSucceededEvent(event) {
                this.subscriptionPending = false;
                this.subscribed = true;
                if (this.subscriptionCancelled) {
                  this.pusher.unsubscribe(this.name);
                } else {
                  this.emit("pusher:subscription_succeeded", event.data);
                }
              }
              handleSubscriptionCountEvent(event) {
                if (event.data.subscription_count) {
                  this.subscriptionCount = event.data.subscription_count;
                }
                this.emit("pusher:subscription_count", event.data);
              }
              subscribe() {
                if (this.subscribed) {
                  return;
                }
                this.subscriptionPending = true;
                this.subscriptionCancelled = false;
                this.authorize(this.pusher.connection.socket_id, (error2, data) => {
                  if (error2) {
                    this.subscriptionPending = false;
                    logger.error(error2.toString());
                    this.emit("pusher:subscription_error", Object.assign({}, {
                      type: "AuthError",
                      error: error2.message
                    }, error2 instanceof HTTPAuthError ? { status: error2.status } : {}));
                  } else {
                    this.pusher.send_event("pusher:subscribe", {
                      auth: data.auth,
                      channel_data: data.channel_data,
                      channel: this.name
                    });
                  }
                });
              }
              unsubscribe() {
                this.subscribed = false;
                this.pusher.send_event("pusher:unsubscribe", {
                  channel: this.name
                });
              }
              cancelSubscription() {
                this.subscriptionCancelled = true;
              }
              reinstateSubscription() {
                this.subscriptionCancelled = false;
              }
            }
            class private_channel_PrivateChannel extends channel_Channel {
              authorize(socketId, callback) {
                return this.pusher.config.channelAuthorizer({
                  channelName: this.name,
                  socketId
                }, callback);
              }
            }
            class members_Members {
              constructor() {
                this.reset();
              }
              get(id) {
                if (Object.prototype.hasOwnProperty.call(this.members, id)) {
                  return {
                    id,
                    info: this.members[id]
                  };
                } else {
                  return null;
                }
              }
              each(callback) {
                objectApply(this.members, (member, id) => {
                  callback(this.get(id));
                });
              }
              setMyID(id) {
                this.myID = id;
              }
              onSubscription(subscriptionData) {
                this.members = subscriptionData.presence.hash;
                this.count = subscriptionData.presence.count;
                this.me = this.get(this.myID);
              }
              addMember(memberData) {
                if (this.get(memberData.user_id) === null) {
                  this.count++;
                }
                this.members[memberData.user_id] = memberData.user_info;
                return this.get(memberData.user_id);
              }
              removeMember(memberData) {
                var member = this.get(memberData.user_id);
                if (member) {
                  delete this.members[memberData.user_id];
                  this.count--;
                }
                return member;
              }
              reset() {
                this.members = {};
                this.count = 0;
                this.myID = null;
                this.me = null;
              }
            }
            var __awaiter = function(thisArg, _arguments, P, generator) {
              function adopt(value) {
                return value instanceof P ? value : new P(function(resolve) {
                  resolve(value);
                });
              }
              return new (P || (P = Promise))(function(resolve, reject) {
                function fulfilled(value) {
                  try {
                    step(generator.next(value));
                  } catch (e) {
                    reject(e);
                  }
                }
                function rejected(value) {
                  try {
                    step(generator["throw"](value));
                  } catch (e) {
                    reject(e);
                  }
                }
                function step(result) {
                  result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
                }
                step((generator = generator.apply(thisArg, _arguments || [])).next());
              });
            };
            class presence_channel_PresenceChannel extends private_channel_PrivateChannel {
              constructor(name, pusher) {
                super(name, pusher);
                this.members = new members_Members();
              }
              authorize(socketId, callback) {
                super.authorize(socketId, (error2, authData) => __awaiter(this, void 0, void 0, function* () {
                  if (!error2) {
                    authData = authData;
                    if (authData.channel_data != null) {
                      var channelData = JSON.parse(authData.channel_data);
                      this.members.setMyID(channelData.user_id);
                    } else {
                      yield this.pusher.user.signinDonePromise;
                      if (this.pusher.user.user_data != null) {
                        this.members.setMyID(this.pusher.user.user_data.id);
                      } else {
                        let suffix = url_store.buildLogSuffix("authorizationEndpoint");
                        logger.error(`Invalid auth response for channel '${this.name}', expected 'channel_data' field. ${suffix}, or the user should be signed in.`);
                        callback("Invalid auth response");
                        return;
                      }
                    }
                  }
                  callback(error2, authData);
                }));
              }
              handleEvent(event) {
                var eventName = event.event;
                if (eventName.indexOf("pusher_internal:") === 0) {
                  this.handleInternalEvent(event);
                } else {
                  var data = event.data;
                  var metadata = {};
                  if (event.user_id) {
                    metadata.user_id = event.user_id;
                  }
                  this.emit(eventName, data, metadata);
                }
              }
              handleInternalEvent(event) {
                var eventName = event.event;
                var data = event.data;
                switch (eventName) {
                  case "pusher_internal:subscription_succeeded":
                    this.handleSubscriptionSucceededEvent(event);
                    break;
                  case "pusher_internal:subscription_count":
                    this.handleSubscriptionCountEvent(event);
                    break;
                  case "pusher_internal:member_added":
                    var addedMember = this.members.addMember(data);
                    this.emit("pusher:member_added", addedMember);
                    break;
                  case "pusher_internal:member_removed":
                    var removedMember = this.members.removeMember(data);
                    if (removedMember) {
                      this.emit("pusher:member_removed", removedMember);
                    }
                    break;
                }
              }
              handleSubscriptionSucceededEvent(event) {
                this.subscriptionPending = false;
                this.subscribed = true;
                if (this.subscriptionCancelled) {
                  this.pusher.unsubscribe(this.name);
                } else {
                  this.members.onSubscription(event.data);
                  this.emit("pusher:subscription_succeeded", this.members);
                }
              }
              disconnect() {
                this.members.reset();
                super.disconnect();
              }
            }
            var utf8 = __webpack_require__(1);
            var base64 = __webpack_require__(0);
            class encrypted_channel_EncryptedChannel extends private_channel_PrivateChannel {
              constructor(name, pusher, nacl) {
                super(name, pusher);
                this.key = null;
                this.nacl = nacl;
              }
              authorize(socketId, callback) {
                super.authorize(socketId, (error2, authData) => {
                  if (error2) {
                    callback(error2, authData);
                    return;
                  }
                  let sharedSecret = authData["shared_secret"];
                  if (!sharedSecret) {
                    callback(new Error(`No shared_secret key in auth payload for encrypted channel: ${this.name}`), null);
                    return;
                  }
                  this.key = Object(base64["decode"])(sharedSecret);
                  delete authData["shared_secret"];
                  callback(null, authData);
                });
              }
              trigger(event, data) {
                throw new UnsupportedFeature("Client events are not currently supported for encrypted channels");
              }
              handleEvent(event) {
                var eventName = event.event;
                var data = event.data;
                if (eventName.indexOf("pusher_internal:") === 0 || eventName.indexOf("pusher:") === 0) {
                  super.handleEvent(event);
                  return;
                }
                this.handleEncryptedEvent(eventName, data);
              }
              handleEncryptedEvent(event, data) {
                if (!this.key) {
                  logger.debug("Received encrypted event before key has been retrieved from the authEndpoint");
                  return;
                }
                if (!data.ciphertext || !data.nonce) {
                  logger.error("Unexpected format for encrypted event, expected object with `ciphertext` and `nonce` fields, got: " + data);
                  return;
                }
                let cipherText = Object(base64["decode"])(data.ciphertext);
                if (cipherText.length < this.nacl.secretbox.overheadLength) {
                  logger.error(`Expected encrypted event ciphertext length to be ${this.nacl.secretbox.overheadLength}, got: ${cipherText.length}`);
                  return;
                }
                let nonce = Object(base64["decode"])(data.nonce);
                if (nonce.length < this.nacl.secretbox.nonceLength) {
                  logger.error(`Expected encrypted event nonce length to be ${this.nacl.secretbox.nonceLength}, got: ${nonce.length}`);
                  return;
                }
                let bytes = this.nacl.secretbox.open(cipherText, nonce, this.key);
                if (bytes === null) {
                  logger.debug("Failed to decrypt an event, probably because it was encrypted with a different key. Fetching a new key from the authEndpoint...");
                  this.authorize(this.pusher.connection.socket_id, (error2, authData) => {
                    if (error2) {
                      logger.error(`Failed to make a request to the authEndpoint: ${authData}. Unable to fetch new key, so dropping encrypted event`);
                      return;
                    }
                    bytes = this.nacl.secretbox.open(cipherText, nonce, this.key);
                    if (bytes === null) {
                      logger.error(`Failed to decrypt event with new key. Dropping encrypted event`);
                      return;
                    }
                    this.emit(event, this.getDataToEmit(bytes));
                    return;
                  });
                  return;
                }
                this.emit(event, this.getDataToEmit(bytes));
              }
              getDataToEmit(bytes) {
                let raw = Object(utf8["decode"])(bytes);
                try {
                  return JSON.parse(raw);
                } catch (_a) {
                  return raw;
                }
              }
            }
            class connection_manager_ConnectionManager extends dispatcher_Dispatcher {
              constructor(key, options) {
                super();
                this.state = "initialized";
                this.connection = null;
                this.key = key;
                this.options = options;
                this.timeline = this.options.timeline;
                this.usingTLS = this.options.useTLS;
                this.errorCallbacks = this.buildErrorCallbacks();
                this.connectionCallbacks = this.buildConnectionCallbacks(this.errorCallbacks);
                this.handshakeCallbacks = this.buildHandshakeCallbacks(this.errorCallbacks);
                var Network = runtime.getNetwork();
                Network.bind("online", () => {
                  this.timeline.info({ netinfo: "online" });
                  if (this.state === "connecting" || this.state === "unavailable") {
                    this.retryIn(0);
                  }
                });
                Network.bind("offline", () => {
                  this.timeline.info({ netinfo: "offline" });
                  if (this.connection) {
                    this.sendActivityCheck();
                  }
                });
                this.updateStrategy();
              }
              connect() {
                if (this.connection || this.runner) {
                  return;
                }
                if (!this.strategy.isSupported()) {
                  this.updateState("failed");
                  return;
                }
                this.updateState("connecting");
                this.startConnecting();
                this.setUnavailableTimer();
              }
              send(data) {
                if (this.connection) {
                  return this.connection.send(data);
                } else {
                  return false;
                }
              }
              send_event(name, data, channel) {
                if (this.connection) {
                  return this.connection.send_event(name, data, channel);
                } else {
                  return false;
                }
              }
              disconnect() {
                this.disconnectInternally();
                this.updateState("disconnected");
              }
              isUsingTLS() {
                return this.usingTLS;
              }
              startConnecting() {
                var callback = (error2, handshake) => {
                  if (error2) {
                    this.runner = this.strategy.connect(0, callback);
                  } else {
                    if (handshake.action === "error") {
                      this.emit("error", {
                        type: "HandshakeError",
                        error: handshake.error
                      });
                      this.timeline.error({ handshakeError: handshake.error });
                    } else {
                      this.abortConnecting();
                      this.handshakeCallbacks[handshake.action](handshake);
                    }
                  }
                };
                this.runner = this.strategy.connect(0, callback);
              }
              abortConnecting() {
                if (this.runner) {
                  this.runner.abort();
                  this.runner = null;
                }
              }
              disconnectInternally() {
                this.abortConnecting();
                this.clearRetryTimer();
                this.clearUnavailableTimer();
                if (this.connection) {
                  var connection = this.abandonConnection();
                  connection.close();
                }
              }
              updateStrategy() {
                this.strategy = this.options.getStrategy({
                  key: this.key,
                  timeline: this.timeline,
                  useTLS: this.usingTLS
                });
              }
              retryIn(delay) {
                this.timeline.info({ action: "retry", delay });
                if (delay > 0) {
                  this.emit("connecting_in", Math.round(delay / 1e3));
                }
                this.retryTimer = new timers_OneOffTimer(delay || 0, () => {
                  this.disconnectInternally();
                  this.connect();
                });
              }
              clearRetryTimer() {
                if (this.retryTimer) {
                  this.retryTimer.ensureAborted();
                  this.retryTimer = null;
                }
              }
              setUnavailableTimer() {
                this.unavailableTimer = new timers_OneOffTimer(this.options.unavailableTimeout, () => {
                  this.updateState("unavailable");
                });
              }
              clearUnavailableTimer() {
                if (this.unavailableTimer) {
                  this.unavailableTimer.ensureAborted();
                }
              }
              sendActivityCheck() {
                this.stopActivityCheck();
                this.connection.ping();
                this.activityTimer = new timers_OneOffTimer(this.options.pongTimeout, () => {
                  this.timeline.error({ pong_timed_out: this.options.pongTimeout });
                  this.retryIn(0);
                });
              }
              resetActivityCheck() {
                this.stopActivityCheck();
                if (this.connection && !this.connection.handlesActivityChecks()) {
                  this.activityTimer = new timers_OneOffTimer(this.activityTimeout, () => {
                    this.sendActivityCheck();
                  });
                }
              }
              stopActivityCheck() {
                if (this.activityTimer) {
                  this.activityTimer.ensureAborted();
                }
              }
              buildConnectionCallbacks(errorCallbacks) {
                return extend3({}, errorCallbacks, {
                  message: (message) => {
                    this.resetActivityCheck();
                    this.emit("message", message);
                  },
                  ping: () => {
                    this.send_event("pusher:pong", {});
                  },
                  activity: () => {
                    this.resetActivityCheck();
                  },
                  error: (error2) => {
                    this.emit("error", error2);
                  },
                  closed: () => {
                    this.abandonConnection();
                    if (this.shouldRetry()) {
                      this.retryIn(1e3);
                    }
                  }
                });
              }
              buildHandshakeCallbacks(errorCallbacks) {
                return extend3({}, errorCallbacks, {
                  connected: (handshake) => {
                    this.activityTimeout = Math.min(this.options.activityTimeout, handshake.activityTimeout, handshake.connection.activityTimeout || Infinity);
                    this.clearUnavailableTimer();
                    this.setConnection(handshake.connection);
                    this.socket_id = this.connection.id;
                    this.updateState("connected", { socket_id: this.socket_id });
                  }
                });
              }
              buildErrorCallbacks() {
                let withErrorEmitted = (callback) => {
                  return (result) => {
                    if (result.error) {
                      this.emit("error", { type: "WebSocketError", error: result.error });
                    }
                    callback(result);
                  };
                };
                return {
                  tls_only: withErrorEmitted(() => {
                    this.usingTLS = true;
                    this.updateStrategy();
                    this.retryIn(0);
                  }),
                  refused: withErrorEmitted(() => {
                    this.disconnect();
                  }),
                  backoff: withErrorEmitted(() => {
                    this.retryIn(1e3);
                  }),
                  retry: withErrorEmitted(() => {
                    this.retryIn(0);
                  })
                };
              }
              setConnection(connection) {
                this.connection = connection;
                for (var event in this.connectionCallbacks) {
                  this.connection.bind(event, this.connectionCallbacks[event]);
                }
                this.resetActivityCheck();
              }
              abandonConnection() {
                if (!this.connection) {
                  return;
                }
                this.stopActivityCheck();
                for (var event in this.connectionCallbacks) {
                  this.connection.unbind(event, this.connectionCallbacks[event]);
                }
                var connection = this.connection;
                this.connection = null;
                return connection;
              }
              updateState(newState, data) {
                var previousState = this.state;
                this.state = newState;
                if (previousState !== newState) {
                  var newStateDescription = newState;
                  if (newStateDescription === "connected") {
                    newStateDescription += " with new socket ID " + data.socket_id;
                  }
                  logger.debug("State changed", previousState + " -> " + newStateDescription);
                  this.timeline.info({ state: newState, params: data });
                  this.emit("state_change", { previous: previousState, current: newState });
                  this.emit(newState, data);
                }
              }
              shouldRetry() {
                return this.state === "connecting" || this.state === "connected";
              }
            }
            class channels_Channels {
              constructor() {
                this.channels = {};
              }
              add(name, pusher) {
                if (!this.channels[name]) {
                  this.channels[name] = createChannel(name, pusher);
                }
                return this.channels[name];
              }
              all() {
                return values(this.channels);
              }
              find(name) {
                return this.channels[name];
              }
              remove(name) {
                var channel = this.channels[name];
                delete this.channels[name];
                return channel;
              }
              disconnect() {
                objectApply(this.channels, function(channel) {
                  channel.disconnect();
                });
              }
            }
            function createChannel(name, pusher) {
              if (name.indexOf("private-encrypted-") === 0) {
                if (pusher.config.nacl) {
                  return factory.createEncryptedChannel(name, pusher, pusher.config.nacl);
                }
                let errMsg = "Tried to subscribe to a private-encrypted- channel but no nacl implementation available";
                let suffix = url_store.buildLogSuffix("encryptedChannelSupport");
                throw new UnsupportedFeature(`${errMsg}. ${suffix}`);
              } else if (name.indexOf("private-") === 0) {
                return factory.createPrivateChannel(name, pusher);
              } else if (name.indexOf("presence-") === 0) {
                return factory.createPresenceChannel(name, pusher);
              } else if (name.indexOf("#") === 0) {
                throw new BadChannelName('Cannot create a channel with name "' + name + '".');
              } else {
                return factory.createChannel(name, pusher);
              }
            }
            var Factory = {
              createChannels() {
                return new channels_Channels();
              },
              createConnectionManager(key, options) {
                return new connection_manager_ConnectionManager(key, options);
              },
              createChannel(name, pusher) {
                return new channel_Channel(name, pusher);
              },
              createPrivateChannel(name, pusher) {
                return new private_channel_PrivateChannel(name, pusher);
              },
              createPresenceChannel(name, pusher) {
                return new presence_channel_PresenceChannel(name, pusher);
              },
              createEncryptedChannel(name, pusher, nacl) {
                return new encrypted_channel_EncryptedChannel(name, pusher, nacl);
              },
              createTimelineSender(timeline, options) {
                return new timeline_sender_TimelineSender(timeline, options);
              },
              createHandshake(transport, callback) {
                return new handshake_Handshake(transport, callback);
              },
              createAssistantToTheTransportManager(manager, transport, options) {
                return new assistant_to_the_transport_manager_AssistantToTheTransportManager(manager, transport, options);
              }
            };
            var factory = Factory;
            class transport_manager_TransportManager {
              constructor(options) {
                this.options = options || {};
                this.livesLeft = this.options.lives || Infinity;
              }
              getAssistant(transport) {
                return factory.createAssistantToTheTransportManager(this, transport, {
                  minPingDelay: this.options.minPingDelay,
                  maxPingDelay: this.options.maxPingDelay
                });
              }
              isAlive() {
                return this.livesLeft > 0;
              }
              reportDeath() {
                this.livesLeft -= 1;
              }
            }
            class sequential_strategy_SequentialStrategy {
              constructor(strategies, options) {
                this.strategies = strategies;
                this.loop = Boolean(options.loop);
                this.failFast = Boolean(options.failFast);
                this.timeout = options.timeout;
                this.timeoutLimit = options.timeoutLimit;
              }
              isSupported() {
                return any(this.strategies, util.method("isSupported"));
              }
              connect(minPriority, callback) {
                var strategies = this.strategies;
                var current = 0;
                var timeout = this.timeout;
                var runner = null;
                var tryNextStrategy = (error2, handshake) => {
                  if (handshake) {
                    callback(null, handshake);
                  } else {
                    current = current + 1;
                    if (this.loop) {
                      current = current % strategies.length;
                    }
                    if (current < strategies.length) {
                      if (timeout) {
                        timeout = timeout * 2;
                        if (this.timeoutLimit) {
                          timeout = Math.min(timeout, this.timeoutLimit);
                        }
                      }
                      runner = this.tryStrategy(strategies[current], minPriority, { timeout, failFast: this.failFast }, tryNextStrategy);
                    } else {
                      callback(true);
                    }
                  }
                };
                runner = this.tryStrategy(strategies[current], minPriority, { timeout, failFast: this.failFast }, tryNextStrategy);
                return {
                  abort: function() {
                    runner.abort();
                  },
                  forceMinPriority: function(p) {
                    minPriority = p;
                    if (runner) {
                      runner.forceMinPriority(p);
                    }
                  }
                };
              }
              tryStrategy(strategy, minPriority, options, callback) {
                var timer = null;
                var runner = null;
                if (options.timeout > 0) {
                  timer = new timers_OneOffTimer(options.timeout, function() {
                    runner.abort();
                    callback(true);
                  });
                }
                runner = strategy.connect(minPriority, function(error2, handshake) {
                  if (error2 && timer && timer.isRunning() && !options.failFast) {
                    return;
                  }
                  if (timer) {
                    timer.ensureAborted();
                  }
                  callback(error2, handshake);
                });
                return {
                  abort: function() {
                    if (timer) {
                      timer.ensureAborted();
                    }
                    runner.abort();
                  },
                  forceMinPriority: function(p) {
                    runner.forceMinPriority(p);
                  }
                };
              }
            }
            class best_connected_ever_strategy_BestConnectedEverStrategy {
              constructor(strategies) {
                this.strategies = strategies;
              }
              isSupported() {
                return any(this.strategies, util.method("isSupported"));
              }
              connect(minPriority, callback) {
                return connect(this.strategies, minPriority, function(i, runners) {
                  return function(error2, handshake) {
                    runners[i].error = error2;
                    if (error2) {
                      if (allRunnersFailed(runners)) {
                        callback(true);
                      }
                      return;
                    }
                    apply(runners, function(runner) {
                      runner.forceMinPriority(handshake.transport.priority);
                    });
                    callback(null, handshake);
                  };
                });
              }
            }
            function connect(strategies, minPriority, callbackBuilder) {
              var runners = map(strategies, function(strategy, i, _, rs) {
                return strategy.connect(minPriority, callbackBuilder(i, rs));
              });
              return {
                abort: function() {
                  apply(runners, abortRunner);
                },
                forceMinPriority: function(p) {
                  apply(runners, function(runner) {
                    runner.forceMinPriority(p);
                  });
                }
              };
            }
            function allRunnersFailed(runners) {
              return collections_all(runners, function(runner) {
                return Boolean(runner.error);
              });
            }
            function abortRunner(runner) {
              if (!runner.error && !runner.aborted) {
                runner.abort();
                runner.aborted = true;
              }
            }
            class websocket_prioritized_cached_strategy_WebSocketPrioritizedCachedStrategy {
              constructor(strategy, transports2, options) {
                this.strategy = strategy;
                this.transports = transports2;
                this.ttl = options.ttl || 1800 * 1e3;
                this.usingTLS = options.useTLS;
                this.timeline = options.timeline;
              }
              isSupported() {
                return this.strategy.isSupported();
              }
              connect(minPriority, callback) {
                var usingTLS = this.usingTLS;
                var info = fetchTransportCache(usingTLS);
                var cacheSkipCount = info && info.cacheSkipCount ? info.cacheSkipCount : 0;
                var strategies = [this.strategy];
                if (info && info.timestamp + this.ttl >= util.now()) {
                  var transport = this.transports[info.transport];
                  if (transport) {
                    if (["ws", "wss"].includes(info.transport) || cacheSkipCount > 3) {
                      this.timeline.info({
                        cached: true,
                        transport: info.transport,
                        latency: info.latency
                      });
                      strategies.push(new sequential_strategy_SequentialStrategy([transport], {
                        timeout: info.latency * 2 + 1e3,
                        failFast: true
                      }));
                    } else {
                      cacheSkipCount++;
                    }
                  }
                }
                var startTimestamp = util.now();
                var runner = strategies.pop().connect(minPriority, function cb(error2, handshake) {
                  if (error2) {
                    flushTransportCache(usingTLS);
                    if (strategies.length > 0) {
                      startTimestamp = util.now();
                      runner = strategies.pop().connect(minPriority, cb);
                    } else {
                      callback(error2);
                    }
                  } else {
                    storeTransportCache(usingTLS, handshake.transport.name, util.now() - startTimestamp, cacheSkipCount);
                    callback(null, handshake);
                  }
                });
                return {
                  abort: function() {
                    runner.abort();
                  },
                  forceMinPriority: function(p) {
                    minPriority = p;
                    if (runner) {
                      runner.forceMinPriority(p);
                    }
                  }
                };
              }
            }
            function getTransportCacheKey(usingTLS) {
              return "pusherTransport" + (usingTLS ? "TLS" : "NonTLS");
            }
            function fetchTransportCache(usingTLS) {
              var storage = runtime.getLocalStorage();
              if (storage) {
                try {
                  var serializedCache = storage[getTransportCacheKey(usingTLS)];
                  if (serializedCache) {
                    return JSON.parse(serializedCache);
                  }
                } catch (e) {
                  flushTransportCache(usingTLS);
                }
              }
              return null;
            }
            function storeTransportCache(usingTLS, transport, latency, cacheSkipCount) {
              var storage = runtime.getLocalStorage();
              if (storage) {
                try {
                  storage[getTransportCacheKey(usingTLS)] = safeJSONStringify({
                    timestamp: util.now(),
                    transport,
                    latency,
                    cacheSkipCount
                  });
                } catch (e) {
                }
              }
            }
            function flushTransportCache(usingTLS) {
              var storage = runtime.getLocalStorage();
              if (storage) {
                try {
                  delete storage[getTransportCacheKey(usingTLS)];
                } catch (e) {
                }
              }
            }
            class delayed_strategy_DelayedStrategy {
              constructor(strategy, { delay: number }) {
                this.strategy = strategy;
                this.options = { delay: number };
              }
              isSupported() {
                return this.strategy.isSupported();
              }
              connect(minPriority, callback) {
                var strategy = this.strategy;
                var runner;
                var timer = new timers_OneOffTimer(this.options.delay, function() {
                  runner = strategy.connect(minPriority, callback);
                });
                return {
                  abort: function() {
                    timer.ensureAborted();
                    if (runner) {
                      runner.abort();
                    }
                  },
                  forceMinPriority: function(p) {
                    minPriority = p;
                    if (runner) {
                      runner.forceMinPriority(p);
                    }
                  }
                };
              }
            }
            class IfStrategy {
              constructor(test, trueBranch, falseBranch) {
                this.test = test;
                this.trueBranch = trueBranch;
                this.falseBranch = falseBranch;
              }
              isSupported() {
                var branch = this.test() ? this.trueBranch : this.falseBranch;
                return branch.isSupported();
              }
              connect(minPriority, callback) {
                var branch = this.test() ? this.trueBranch : this.falseBranch;
                return branch.connect(minPriority, callback);
              }
            }
            class FirstConnectedStrategy {
              constructor(strategy) {
                this.strategy = strategy;
              }
              isSupported() {
                return this.strategy.isSupported();
              }
              connect(minPriority, callback) {
                var runner = this.strategy.connect(minPriority, function(error2, handshake) {
                  if (handshake) {
                    runner.abort();
                  }
                  callback(error2, handshake);
                });
                return runner;
              }
            }
            function testSupportsStrategy(strategy) {
              return function() {
                return strategy.isSupported();
              };
            }
            var getDefaultStrategy = function(config2, baseOptions, defineTransport) {
              var definedTransports = {};
              function defineTransportStrategy(name, type, priority, options, manager) {
                var transport = defineTransport(config2, name, type, priority, options, manager);
                definedTransports[name] = transport;
                return transport;
              }
              var ws_options = Object.assign({}, baseOptions, {
                hostNonTLS: config2.wsHost + ":" + config2.wsPort,
                hostTLS: config2.wsHost + ":" + config2.wssPort,
                httpPath: config2.wsPath
              });
              var wss_options = Object.assign({}, ws_options, {
                useTLS: true
              });
              var sockjs_options = Object.assign({}, baseOptions, {
                hostNonTLS: config2.httpHost + ":" + config2.httpPort,
                hostTLS: config2.httpHost + ":" + config2.httpsPort,
                httpPath: config2.httpPath
              });
              var timeouts = {
                loop: true,
                timeout: 15e3,
                timeoutLimit: 6e4
              };
              var ws_manager = new transport_manager_TransportManager({
                minPingDelay: 1e4,
                maxPingDelay: config2.activityTimeout
              });
              var streaming_manager = new transport_manager_TransportManager({
                lives: 2,
                minPingDelay: 1e4,
                maxPingDelay: config2.activityTimeout
              });
              var ws_transport = defineTransportStrategy("ws", "ws", 3, ws_options, ws_manager);
              var wss_transport = defineTransportStrategy("wss", "ws", 3, wss_options, ws_manager);
              var sockjs_transport = defineTransportStrategy("sockjs", "sockjs", 1, sockjs_options);
              var xhr_streaming_transport = defineTransportStrategy("xhr_streaming", "xhr_streaming", 1, sockjs_options, streaming_manager);
              var xdr_streaming_transport = defineTransportStrategy("xdr_streaming", "xdr_streaming", 1, sockjs_options, streaming_manager);
              var xhr_polling_transport = defineTransportStrategy("xhr_polling", "xhr_polling", 1, sockjs_options);
              var xdr_polling_transport = defineTransportStrategy("xdr_polling", "xdr_polling", 1, sockjs_options);
              var ws_loop = new sequential_strategy_SequentialStrategy([ws_transport], timeouts);
              var wss_loop = new sequential_strategy_SequentialStrategy([wss_transport], timeouts);
              var sockjs_loop = new sequential_strategy_SequentialStrategy([sockjs_transport], timeouts);
              var streaming_loop = new sequential_strategy_SequentialStrategy([
                new IfStrategy(testSupportsStrategy(xhr_streaming_transport), xhr_streaming_transport, xdr_streaming_transport)
              ], timeouts);
              var polling_loop = new sequential_strategy_SequentialStrategy([
                new IfStrategy(testSupportsStrategy(xhr_polling_transport), xhr_polling_transport, xdr_polling_transport)
              ], timeouts);
              var http_loop = new sequential_strategy_SequentialStrategy([
                new IfStrategy(testSupportsStrategy(streaming_loop), new best_connected_ever_strategy_BestConnectedEverStrategy([
                  streaming_loop,
                  new delayed_strategy_DelayedStrategy(polling_loop, { delay: 4e3 })
                ]), polling_loop)
              ], timeouts);
              var http_fallback_loop = new IfStrategy(testSupportsStrategy(http_loop), http_loop, sockjs_loop);
              var wsStrategy;
              if (baseOptions.useTLS) {
                wsStrategy = new best_connected_ever_strategy_BestConnectedEverStrategy([
                  ws_loop,
                  new delayed_strategy_DelayedStrategy(http_fallback_loop, { delay: 2e3 })
                ]);
              } else {
                wsStrategy = new best_connected_ever_strategy_BestConnectedEverStrategy([
                  ws_loop,
                  new delayed_strategy_DelayedStrategy(wss_loop, { delay: 2e3 }),
                  new delayed_strategy_DelayedStrategy(http_fallback_loop, { delay: 5e3 })
                ]);
              }
              return new websocket_prioritized_cached_strategy_WebSocketPrioritizedCachedStrategy(new FirstConnectedStrategy(new IfStrategy(testSupportsStrategy(ws_transport), wsStrategy, http_fallback_loop)), definedTransports, {
                ttl: 18e5,
                timeline: baseOptions.timeline,
                useTLS: baseOptions.useTLS
              });
            };
            var default_strategy = getDefaultStrategy;
            var transport_connection_initializer = (function() {
              var self = this;
              self.timeline.info(self.buildTimelineMessage({
                transport: self.name + (self.options.useTLS ? "s" : "")
              }));
              if (self.hooks.isInitialized()) {
                self.changeState("initialized");
              } else if (self.hooks.file) {
                self.changeState("initializing");
                Dependencies.load(self.hooks.file, { useTLS: self.options.useTLS }, function(error2, callback) {
                  if (self.hooks.isInitialized()) {
                    self.changeState("initialized");
                    callback(true);
                  } else {
                    if (error2) {
                      self.onError(error2);
                    }
                    self.onClose();
                    callback(false);
                  }
                });
              } else {
                self.onClose();
              }
            });
            var http_xdomain_request_hooks = {
              getRequest: function(socket) {
                var xdr = new window.XDomainRequest();
                xdr.ontimeout = function() {
                  socket.emit("error", new RequestTimedOut());
                  socket.close();
                };
                xdr.onerror = function(e) {
                  socket.emit("error", e);
                  socket.close();
                };
                xdr.onprogress = function() {
                  if (xdr.responseText && xdr.responseText.length > 0) {
                    socket.onChunk(200, xdr.responseText);
                  }
                };
                xdr.onload = function() {
                  if (xdr.responseText && xdr.responseText.length > 0) {
                    socket.onChunk(200, xdr.responseText);
                  }
                  socket.emit("finished", 200);
                  socket.close();
                };
                return xdr;
              },
              abortRequest: function(xdr) {
                xdr.ontimeout = xdr.onerror = xdr.onprogress = xdr.onload = null;
                xdr.abort();
              }
            };
            var http_xdomain_request = http_xdomain_request_hooks;
            const MAX_BUFFER_LENGTH = 256 * 1024;
            class http_request_HTTPRequest extends dispatcher_Dispatcher {
              constructor(hooks, method, url) {
                super();
                this.hooks = hooks;
                this.method = method;
                this.url = url;
              }
              start(payload) {
                this.position = 0;
                this.xhr = this.hooks.getRequest(this);
                this.unloader = () => {
                  this.close();
                };
                runtime.addUnloadListener(this.unloader);
                this.xhr.open(this.method, this.url, true);
                if (this.xhr.setRequestHeader) {
                  this.xhr.setRequestHeader("Content-Type", "application/json");
                }
                this.xhr.send(payload);
              }
              close() {
                if (this.unloader) {
                  runtime.removeUnloadListener(this.unloader);
                  this.unloader = null;
                }
                if (this.xhr) {
                  this.hooks.abortRequest(this.xhr);
                  this.xhr = null;
                }
              }
              onChunk(status, data) {
                while (true) {
                  var chunk = this.advanceBuffer(data);
                  if (chunk) {
                    this.emit("chunk", { status, data: chunk });
                  } else {
                    break;
                  }
                }
                if (this.isBufferTooLong(data)) {
                  this.emit("buffer_too_long");
                }
              }
              advanceBuffer(buffer) {
                var unreadData = buffer.slice(this.position);
                var endOfLinePosition = unreadData.indexOf("\n");
                if (endOfLinePosition !== -1) {
                  this.position += endOfLinePosition + 1;
                  return unreadData.slice(0, endOfLinePosition);
                } else {
                  return null;
                }
              }
              isBufferTooLong(buffer) {
                return this.position === buffer.length && buffer.length > MAX_BUFFER_LENGTH;
              }
            }
            var State;
            (function(State2) {
              State2[State2["CONNECTING"] = 0] = "CONNECTING";
              State2[State2["OPEN"] = 1] = "OPEN";
              State2[State2["CLOSED"] = 3] = "CLOSED";
            })(State || (State = {}));
            var state = State;
            var autoIncrement = 1;
            class http_socket_HTTPSocket {
              constructor(hooks, url) {
                this.hooks = hooks;
                this.session = randomNumber(1e3) + "/" + randomString(8);
                this.location = getLocation(url);
                this.readyState = state.CONNECTING;
                this.openStream();
              }
              send(payload) {
                return this.sendRaw(JSON.stringify([payload]));
              }
              ping() {
                this.hooks.sendHeartbeat(this);
              }
              close(code, reason) {
                this.onClose(code, reason, true);
              }
              sendRaw(payload) {
                if (this.readyState === state.OPEN) {
                  try {
                    runtime.createSocketRequest("POST", getUniqueURL(getSendURL(this.location, this.session))).start(payload);
                    return true;
                  } catch (e) {
                    return false;
                  }
                } else {
                  return false;
                }
              }
              reconnect() {
                this.closeStream();
                this.openStream();
              }
              onClose(code, reason, wasClean) {
                this.closeStream();
                this.readyState = state.CLOSED;
                if (this.onclose) {
                  this.onclose({
                    code,
                    reason,
                    wasClean
                  });
                }
              }
              onChunk(chunk) {
                if (chunk.status !== 200) {
                  return;
                }
                if (this.readyState === state.OPEN) {
                  this.onActivity();
                }
                var payload;
                var type = chunk.data.slice(0, 1);
                switch (type) {
                  case "o":
                    payload = JSON.parse(chunk.data.slice(1) || "{}");
                    this.onOpen(payload);
                    break;
                  case "a":
                    payload = JSON.parse(chunk.data.slice(1) || "[]");
                    for (var i = 0; i < payload.length; i++) {
                      this.onEvent(payload[i]);
                    }
                    break;
                  case "m":
                    payload = JSON.parse(chunk.data.slice(1) || "null");
                    this.onEvent(payload);
                    break;
                  case "h":
                    this.hooks.onHeartbeat(this);
                    break;
                  case "c":
                    payload = JSON.parse(chunk.data.slice(1) || "[]");
                    this.onClose(payload[0], payload[1], true);
                    break;
                }
              }
              onOpen(options) {
                if (this.readyState === state.CONNECTING) {
                  if (options && options.hostname) {
                    this.location.base = replaceHost(this.location.base, options.hostname);
                  }
                  this.readyState = state.OPEN;
                  if (this.onopen) {
                    this.onopen();
                  }
                } else {
                  this.onClose(1006, "Server lost session", true);
                }
              }
              onEvent(event) {
                if (this.readyState === state.OPEN && this.onmessage) {
                  this.onmessage({ data: event });
                }
              }
              onActivity() {
                if (this.onactivity) {
                  this.onactivity();
                }
              }
              onError(error2) {
                if (this.onerror) {
                  this.onerror(error2);
                }
              }
              openStream() {
                this.stream = runtime.createSocketRequest("POST", getUniqueURL(this.hooks.getReceiveURL(this.location, this.session)));
                this.stream.bind("chunk", (chunk) => {
                  this.onChunk(chunk);
                });
                this.stream.bind("finished", (status) => {
                  this.hooks.onFinished(this, status);
                });
                this.stream.bind("buffer_too_long", () => {
                  this.reconnect();
                });
                try {
                  this.stream.start();
                } catch (error2) {
                  util.defer(() => {
                    this.onError(error2);
                    this.onClose(1006, "Could not start streaming", false);
                  });
                }
              }
              closeStream() {
                if (this.stream) {
                  this.stream.unbind_all();
                  this.stream.close();
                  this.stream = null;
                }
              }
            }
            function getLocation(url) {
              var parts = /([^\?]*)\/*(\??.*)/.exec(url);
              return {
                base: parts[1],
                queryString: parts[2]
              };
            }
            function getSendURL(url, session2) {
              return url.base + "/" + session2 + "/xhr_send";
            }
            function getUniqueURL(url) {
              var separator = url.indexOf("?") === -1 ? "?" : "&";
              return url + separator + "t=" + +/* @__PURE__ */ new Date() + "&n=" + autoIncrement++;
            }
            function replaceHost(url, hostname) {
              var urlParts = /(https?:\/\/)([^\/:]+)((\/|:)?.*)/.exec(url);
              return urlParts[1] + hostname + urlParts[3];
            }
            function randomNumber(max) {
              return runtime.randomInt(max);
            }
            function randomString(length) {
              var result = [];
              for (var i = 0; i < length; i++) {
                result.push(randomNumber(32).toString(32));
              }
              return result.join("");
            }
            var http_socket = http_socket_HTTPSocket;
            var http_streaming_socket_hooks = {
              getReceiveURL: function(url, session2) {
                return url.base + "/" + session2 + "/xhr_streaming" + url.queryString;
              },
              onHeartbeat: function(socket) {
                socket.sendRaw("[]");
              },
              sendHeartbeat: function(socket) {
                socket.sendRaw("[]");
              },
              onFinished: function(socket, status) {
                socket.onClose(1006, "Connection interrupted (" + status + ")", false);
              }
            };
            var http_streaming_socket = http_streaming_socket_hooks;
            var http_polling_socket_hooks = {
              getReceiveURL: function(url, session2) {
                return url.base + "/" + session2 + "/xhr" + url.queryString;
              },
              onHeartbeat: function() {
              },
              sendHeartbeat: function(socket) {
                socket.sendRaw("[]");
              },
              onFinished: function(socket, status) {
                if (status === 200) {
                  socket.reconnect();
                } else {
                  socket.onClose(1006, "Connection interrupted (" + status + ")", false);
                }
              }
            };
            var http_polling_socket = http_polling_socket_hooks;
            var http_xhr_request_hooks = {
              getRequest: function(socket) {
                var Constructor = runtime.getXHRAPI();
                var xhr = new Constructor();
                xhr.onreadystatechange = xhr.onprogress = function() {
                  switch (xhr.readyState) {
                    case 3:
                      if (xhr.responseText && xhr.responseText.length > 0) {
                        socket.onChunk(xhr.status, xhr.responseText);
                      }
                      break;
                    case 4:
                      if (xhr.responseText && xhr.responseText.length > 0) {
                        socket.onChunk(xhr.status, xhr.responseText);
                      }
                      socket.emit("finished", xhr.status);
                      socket.close();
                      break;
                  }
                };
                return xhr;
              },
              abortRequest: function(xhr) {
                xhr.onreadystatechange = null;
                xhr.abort();
              }
            };
            var http_xhr_request = http_xhr_request_hooks;
            var HTTP = {
              createStreamingSocket(url) {
                return this.createSocket(http_streaming_socket, url);
              },
              createPollingSocket(url) {
                return this.createSocket(http_polling_socket, url);
              },
              createSocket(hooks, url) {
                return new http_socket(hooks, url);
              },
              createXHR(method, url) {
                return this.createRequest(http_xhr_request, method, url);
              },
              createRequest(hooks, method, url) {
                return new http_request_HTTPRequest(hooks, method, url);
              }
            };
            var http_http = HTTP;
            http_http.createXDR = function(method, url) {
              return this.createRequest(http_xdomain_request, method, url);
            };
            var web_http_http = http_http;
            var Runtime = {
              nextAuthCallbackID: 1,
              auth_callbacks: {},
              ScriptReceivers,
              DependenciesReceivers,
              getDefaultStrategy: default_strategy,
              Transports: transports_transports,
              transportConnectionInitializer: transport_connection_initializer,
              HTTPFactory: web_http_http,
              TimelineTransport: jsonp_timeline,
              getXHRAPI() {
                return window.XMLHttpRequest;
              },
              getWebSocketAPI() {
                return window.WebSocket || window.MozWebSocket;
              },
              setup(PusherClass) {
                window.Pusher = PusherClass;
                var initializeOnDocumentBody = () => {
                  this.onDocumentBody(PusherClass.ready);
                };
                if (!window.JSON) {
                  Dependencies.load("json2", {}, initializeOnDocumentBody);
                } else {
                  initializeOnDocumentBody();
                }
              },
              getDocument() {
                return document;
              },
              getProtocol() {
                return this.getDocument().location.protocol;
              },
              getAuthorizers() {
                return { ajax: xhr_auth, jsonp: jsonp_auth };
              },
              onDocumentBody(callback) {
                if (document.body) {
                  callback();
                } else {
                  setTimeout(() => {
                    this.onDocumentBody(callback);
                  }, 0);
                }
              },
              createJSONPRequest(url, data) {
                return new jsonp_request_JSONPRequest(url, data);
              },
              createScriptRequest(src) {
                return new ScriptRequest(src);
              },
              getLocalStorage() {
                try {
                  return window.localStorage;
                } catch (e) {
                  return void 0;
                }
              },
              createXHR() {
                if (this.getXHRAPI()) {
                  return this.createXMLHttpRequest();
                } else {
                  return this.createMicrosoftXHR();
                }
              },
              createXMLHttpRequest() {
                var Constructor = this.getXHRAPI();
                return new Constructor();
              },
              createMicrosoftXHR() {
                return new ActiveXObject("Microsoft.XMLHTTP");
              },
              getNetwork() {
                return net_info_Network;
              },
              createWebSocket(url) {
                var Constructor = this.getWebSocketAPI();
                return new Constructor(url);
              },
              createSocketRequest(method, url) {
                if (this.isXHRSupported()) {
                  return this.HTTPFactory.createXHR(method, url);
                } else if (this.isXDRSupported(url.indexOf("https:") === 0)) {
                  return this.HTTPFactory.createXDR(method, url);
                } else {
                  throw "Cross-origin HTTP requests are not supported";
                }
              },
              isXHRSupported() {
                var Constructor = this.getXHRAPI();
                return Boolean(Constructor) && new Constructor().withCredentials !== void 0;
              },
              isXDRSupported(useTLS) {
                var protocol = useTLS ? "https:" : "http:";
                var documentProtocol = this.getProtocol();
                return Boolean(window["XDomainRequest"]) && documentProtocol === protocol;
              },
              addUnloadListener(listener) {
                if (window.addEventListener !== void 0) {
                  window.addEventListener("unload", listener, false);
                } else if (window.attachEvent !== void 0) {
                  window.attachEvent("onunload", listener);
                }
              },
              removeUnloadListener(listener) {
                if (window.addEventListener !== void 0) {
                  window.removeEventListener("unload", listener, false);
                } else if (window.detachEvent !== void 0) {
                  window.detachEvent("onunload", listener);
                }
              },
              randomInt(max) {
                const random = function() {
                  const crypto = window.crypto || window["msCrypto"];
                  const random2 = crypto.getRandomValues(new Uint32Array(1))[0];
                  return random2 / Math.pow(2, 32);
                };
                return Math.floor(random() * max);
              }
            };
            var runtime = Runtime;
            var TimelineLevel;
            (function(TimelineLevel2) {
              TimelineLevel2[TimelineLevel2["ERROR"] = 3] = "ERROR";
              TimelineLevel2[TimelineLevel2["INFO"] = 6] = "INFO";
              TimelineLevel2[TimelineLevel2["DEBUG"] = 7] = "DEBUG";
            })(TimelineLevel || (TimelineLevel = {}));
            var timeline_level = TimelineLevel;
            class timeline_Timeline {
              constructor(key, session2, options) {
                this.key = key;
                this.session = session2;
                this.events = [];
                this.options = options || {};
                this.sent = 0;
                this.uniqueID = 0;
              }
              log(level, event) {
                if (level <= this.options.level) {
                  this.events.push(extend3({}, event, { timestamp: util.now() }));
                  if (this.options.limit && this.events.length > this.options.limit) {
                    this.events.shift();
                  }
                }
              }
              error(event) {
                this.log(timeline_level.ERROR, event);
              }
              info(event) {
                this.log(timeline_level.INFO, event);
              }
              debug(event) {
                this.log(timeline_level.DEBUG, event);
              }
              isEmpty() {
                return this.events.length === 0;
              }
              send(sendfn, callback) {
                var data = extend3({
                  session: this.session,
                  bundle: this.sent + 1,
                  key: this.key,
                  lib: "js",
                  version: this.options.version,
                  cluster: this.options.cluster,
                  features: this.options.features,
                  timeline: this.events
                }, this.options.params);
                this.events = [];
                sendfn(data, (error2, result) => {
                  if (!error2) {
                    this.sent++;
                  }
                  if (callback) {
                    callback(error2, result);
                  }
                });
                return true;
              }
              generateUniqueID() {
                this.uniqueID++;
                return this.uniqueID;
              }
            }
            class transport_strategy_TransportStrategy {
              constructor(name, priority, transport, options) {
                this.name = name;
                this.priority = priority;
                this.transport = transport;
                this.options = options || {};
              }
              isSupported() {
                return this.transport.isSupported({
                  useTLS: this.options.useTLS
                });
              }
              connect(minPriority, callback) {
                if (!this.isSupported()) {
                  return failAttempt(new UnsupportedStrategy(), callback);
                } else if (this.priority < minPriority) {
                  return failAttempt(new TransportPriorityTooLow(), callback);
                }
                var connected = false;
                var transport = this.transport.createConnection(this.name, this.priority, this.options.key, this.options);
                var handshake = null;
                var onInitialized = function() {
                  transport.unbind("initialized", onInitialized);
                  transport.connect();
                };
                var onOpen = function() {
                  handshake = factory.createHandshake(transport, function(result) {
                    connected = true;
                    unbindListeners();
                    callback(null, result);
                  });
                };
                var onError = function(error2) {
                  unbindListeners();
                  callback(error2);
                };
                var onClosed = function() {
                  unbindListeners();
                  var serializedTransport;
                  serializedTransport = safeJSONStringify(transport);
                  callback(new TransportClosed(serializedTransport));
                };
                var unbindListeners = function() {
                  transport.unbind("initialized", onInitialized);
                  transport.unbind("open", onOpen);
                  transport.unbind("error", onError);
                  transport.unbind("closed", onClosed);
                };
                transport.bind("initialized", onInitialized);
                transport.bind("open", onOpen);
                transport.bind("error", onError);
                transport.bind("closed", onClosed);
                transport.initialize();
                return {
                  abort: () => {
                    if (connected) {
                      return;
                    }
                    unbindListeners();
                    if (handshake) {
                      handshake.close();
                    } else {
                      transport.close();
                    }
                  },
                  forceMinPriority: (p) => {
                    if (connected) {
                      return;
                    }
                    if (this.priority < p) {
                      if (handshake) {
                        handshake.close();
                      } else {
                        transport.close();
                      }
                    }
                  }
                };
              }
            }
            function failAttempt(error2, callback) {
              util.defer(function() {
                callback(error2);
              });
              return {
                abort: function() {
                },
                forceMinPriority: function() {
                }
              };
            }
            const { Transports: strategy_builder_Transports } = runtime;
            var strategy_builder_defineTransport = function(config2, name, type, priority, options, manager) {
              var transportClass = strategy_builder_Transports[type];
              if (!transportClass) {
                throw new UnsupportedTransport(type);
              }
              var enabled = (!config2.enabledTransports || arrayIndexOf(config2.enabledTransports, name) !== -1) && (!config2.disabledTransports || arrayIndexOf(config2.disabledTransports, name) === -1);
              var transport;
              if (enabled) {
                options = Object.assign({ ignoreNullOrigin: config2.ignoreNullOrigin }, options);
                transport = new transport_strategy_TransportStrategy(name, priority, manager ? manager.getAssistant(transportClass) : transportClass, options);
              } else {
                transport = strategy_builder_UnsupportedStrategy;
              }
              return transport;
            };
            var strategy_builder_UnsupportedStrategy = {
              isSupported: function() {
                return false;
              },
              connect: function(_, callback) {
                var deferred = util.defer(function() {
                  callback(new UnsupportedStrategy());
                });
                return {
                  abort: function() {
                    deferred.ensureAborted();
                  },
                  forceMinPriority: function() {
                  }
                };
              }
            };
            function validateOptions(options) {
              if (options == null) {
                throw "You must pass an options object";
              }
              if (options.cluster == null) {
                throw "Options object must provide a cluster";
              }
              if ("disableStats" in options) {
                logger.warn("The disableStats option is deprecated in favor of enableStats");
              }
            }
            const composeChannelQuery = (params, authOptions) => {
              var query = "socket_id=" + encodeURIComponent(params.socketId);
              for (var key in authOptions.params) {
                query += "&" + encodeURIComponent(key) + "=" + encodeURIComponent(authOptions.params[key]);
              }
              if (authOptions.paramsProvider != null) {
                let dynamicParams = authOptions.paramsProvider();
                for (var key in dynamicParams) {
                  query += "&" + encodeURIComponent(key) + "=" + encodeURIComponent(dynamicParams[key]);
                }
              }
              return query;
            };
            const UserAuthenticator = (authOptions) => {
              if (typeof runtime.getAuthorizers()[authOptions.transport] === "undefined") {
                throw `'${authOptions.transport}' is not a recognized auth transport`;
              }
              return (params, callback) => {
                const query = composeChannelQuery(params, authOptions);
                runtime.getAuthorizers()[authOptions.transport](runtime, query, authOptions, AuthRequestType.UserAuthentication, callback);
              };
            };
            var user_authenticator = UserAuthenticator;
            const channel_authorizer_composeChannelQuery = (params, authOptions) => {
              var query = "socket_id=" + encodeURIComponent(params.socketId);
              query += "&channel_name=" + encodeURIComponent(params.channelName);
              for (var key in authOptions.params) {
                query += "&" + encodeURIComponent(key) + "=" + encodeURIComponent(authOptions.params[key]);
              }
              if (authOptions.paramsProvider != null) {
                let dynamicParams = authOptions.paramsProvider();
                for (var key in dynamicParams) {
                  query += "&" + encodeURIComponent(key) + "=" + encodeURIComponent(dynamicParams[key]);
                }
              }
              return query;
            };
            const ChannelAuthorizer = (authOptions) => {
              if (typeof runtime.getAuthorizers()[authOptions.transport] === "undefined") {
                throw `'${authOptions.transport}' is not a recognized auth transport`;
              }
              return (params, callback) => {
                const query = channel_authorizer_composeChannelQuery(params, authOptions);
                runtime.getAuthorizers()[authOptions.transport](runtime, query, authOptions, AuthRequestType.ChannelAuthorization, callback);
              };
            };
            var channel_authorizer = ChannelAuthorizer;
            const ChannelAuthorizerProxy = (pusher, authOptions, channelAuthorizerGenerator) => {
              const deprecatedAuthorizerOptions = {
                authTransport: authOptions.transport,
                authEndpoint: authOptions.endpoint,
                auth: {
                  params: authOptions.params,
                  headers: authOptions.headers
                }
              };
              return (params, callback) => {
                const channel = pusher.channel(params.channelName);
                const channelAuthorizer = channelAuthorizerGenerator(channel, deprecatedAuthorizerOptions);
                channelAuthorizer.authorize(params.socketId, callback);
              };
            };
            function getConfig2(opts, pusher) {
              let config2 = {
                activityTimeout: opts.activityTimeout || defaults.activityTimeout,
                cluster: opts.cluster,
                httpPath: opts.httpPath || defaults.httpPath,
                httpPort: opts.httpPort || defaults.httpPort,
                httpsPort: opts.httpsPort || defaults.httpsPort,
                pongTimeout: opts.pongTimeout || defaults.pongTimeout,
                statsHost: opts.statsHost || defaults.stats_host,
                unavailableTimeout: opts.unavailableTimeout || defaults.unavailableTimeout,
                wsPath: opts.wsPath || defaults.wsPath,
                wsPort: opts.wsPort || defaults.wsPort,
                wssPort: opts.wssPort || defaults.wssPort,
                enableStats: getEnableStatsConfig(opts),
                httpHost: getHttpHost(opts),
                useTLS: shouldUseTLS(opts),
                wsHost: getWebsocketHost(opts),
                userAuthenticator: buildUserAuthenticator(opts),
                channelAuthorizer: buildChannelAuthorizer(opts, pusher)
              };
              if ("disabledTransports" in opts)
                config2.disabledTransports = opts.disabledTransports;
              if ("enabledTransports" in opts)
                config2.enabledTransports = opts.enabledTransports;
              if ("ignoreNullOrigin" in opts)
                config2.ignoreNullOrigin = opts.ignoreNullOrigin;
              if ("timelineParams" in opts)
                config2.timelineParams = opts.timelineParams;
              if ("nacl" in opts) {
                config2.nacl = opts.nacl;
              }
              return config2;
            }
            function getHttpHost(opts) {
              if (opts.httpHost) {
                return opts.httpHost;
              }
              if (opts.cluster) {
                return `sockjs-${opts.cluster}.pusher.com`;
              }
              return defaults.httpHost;
            }
            function getWebsocketHost(opts) {
              if (opts.wsHost) {
                return opts.wsHost;
              }
              return getWebsocketHostFromCluster(opts.cluster);
            }
            function getWebsocketHostFromCluster(cluster) {
              return `ws-${cluster}.pusher.com`;
            }
            function shouldUseTLS(opts) {
              if (runtime.getProtocol() === "https:") {
                return true;
              } else if (opts.forceTLS === false) {
                return false;
              }
              return true;
            }
            function getEnableStatsConfig(opts) {
              if ("enableStats" in opts) {
                return opts.enableStats;
              }
              if ("disableStats" in opts) {
                return !opts.disableStats;
              }
              return false;
            }
            function buildUserAuthenticator(opts) {
              const userAuthentication = Object.assign(Object.assign({}, defaults.userAuthentication), opts.userAuthentication);
              if ("customHandler" in userAuthentication && userAuthentication["customHandler"] != null) {
                return userAuthentication["customHandler"];
              }
              return user_authenticator(userAuthentication);
            }
            function buildChannelAuth(opts, pusher) {
              let channelAuthorization;
              if ("channelAuthorization" in opts) {
                channelAuthorization = Object.assign(Object.assign({}, defaults.channelAuthorization), opts.channelAuthorization);
              } else {
                channelAuthorization = {
                  transport: opts.authTransport || defaults.authTransport,
                  endpoint: opts.authEndpoint || defaults.authEndpoint
                };
                if ("auth" in opts) {
                  if ("params" in opts.auth)
                    channelAuthorization.params = opts.auth.params;
                  if ("headers" in opts.auth)
                    channelAuthorization.headers = opts.auth.headers;
                }
                if ("authorizer" in opts)
                  channelAuthorization.customHandler = ChannelAuthorizerProxy(pusher, channelAuthorization, opts.authorizer);
              }
              return channelAuthorization;
            }
            function buildChannelAuthorizer(opts, pusher) {
              const channelAuthorization = buildChannelAuth(opts, pusher);
              if ("customHandler" in channelAuthorization && channelAuthorization["customHandler"] != null) {
                return channelAuthorization["customHandler"];
              }
              return channel_authorizer(channelAuthorization);
            }
            class watchlist_WatchlistFacade extends dispatcher_Dispatcher {
              constructor(pusher) {
                super(function(eventName, data) {
                  logger.debug(`No callbacks on watchlist events for ${eventName}`);
                });
                this.pusher = pusher;
                this.bindWatchlistInternalEvent();
              }
              handleEvent(pusherEvent) {
                pusherEvent.data.events.forEach((watchlistEvent) => {
                  this.emit(watchlistEvent.name, watchlistEvent);
                });
              }
              bindWatchlistInternalEvent() {
                this.pusher.connection.bind("message", (pusherEvent) => {
                  var eventName = pusherEvent.event;
                  if (eventName === "pusher_internal:watchlist_events") {
                    this.handleEvent(pusherEvent);
                  }
                });
              }
            }
            function flatPromise() {
              let resolve, reject;
              const promise = new Promise((res, rej) => {
                resolve = res;
                reject = rej;
              });
              return { promise, resolve, reject };
            }
            var flat_promise = flatPromise;
            class user_UserFacade extends dispatcher_Dispatcher {
              constructor(pusher) {
                super(function(eventName, data) {
                  logger.debug("No callbacks on user for " + eventName);
                });
                this.signin_requested = false;
                this.user_data = null;
                this.serverToUserChannel = null;
                this.signinDonePromise = null;
                this._signinDoneResolve = null;
                this._onAuthorize = (err, authData) => {
                  if (err) {
                    logger.warn(`Error during signin: ${err}`);
                    this._cleanup();
                    return;
                  }
                  this.pusher.send_event("pusher:signin", {
                    auth: authData.auth,
                    user_data: authData.user_data
                  });
                };
                this.pusher = pusher;
                this.pusher.connection.bind("state_change", ({ previous, current }) => {
                  if (previous !== "connected" && current === "connected") {
                    this._signin();
                  }
                  if (previous === "connected" && current !== "connected") {
                    this._cleanup();
                    this._newSigninPromiseIfNeeded();
                  }
                });
                this.watchlist = new watchlist_WatchlistFacade(pusher);
                this.pusher.connection.bind("message", (event) => {
                  var eventName = event.event;
                  if (eventName === "pusher:signin_success") {
                    this._onSigninSuccess(event.data);
                  }
                  if (this.serverToUserChannel && this.serverToUserChannel.name === event.channel) {
                    this.serverToUserChannel.handleEvent(event);
                  }
                });
              }
              signin() {
                if (this.signin_requested) {
                  return;
                }
                this.signin_requested = true;
                this._signin();
              }
              _signin() {
                if (!this.signin_requested) {
                  return;
                }
                this._newSigninPromiseIfNeeded();
                if (this.pusher.connection.state !== "connected") {
                  return;
                }
                this.pusher.config.userAuthenticator({
                  socketId: this.pusher.connection.socket_id
                }, this._onAuthorize);
              }
              _onSigninSuccess(data) {
                try {
                  this.user_data = JSON.parse(data.user_data);
                } catch (e) {
                  logger.error(`Failed parsing user data after signin: ${data.user_data}`);
                  this._cleanup();
                  return;
                }
                if (typeof this.user_data.id !== "string" || this.user_data.id === "") {
                  logger.error(`user_data doesn't contain an id. user_data: ${this.user_data}`);
                  this._cleanup();
                  return;
                }
                this._signinDoneResolve();
                this._subscribeChannels();
              }
              _subscribeChannels() {
                const ensure_subscribed = (channel) => {
                  if (channel.subscriptionPending && channel.subscriptionCancelled) {
                    channel.reinstateSubscription();
                  } else if (!channel.subscriptionPending && this.pusher.connection.state === "connected") {
                    channel.subscribe();
                  }
                };
                this.serverToUserChannel = new channel_Channel(`#server-to-user-${this.user_data.id}`, this.pusher);
                this.serverToUserChannel.bind_global((eventName, data) => {
                  if (eventName.indexOf("pusher_internal:") === 0 || eventName.indexOf("pusher:") === 0) {
                    return;
                  }
                  this.emit(eventName, data);
                });
                ensure_subscribed(this.serverToUserChannel);
              }
              _cleanup() {
                this.user_data = null;
                if (this.serverToUserChannel) {
                  this.serverToUserChannel.unbind_all();
                  this.serverToUserChannel.disconnect();
                  this.serverToUserChannel = null;
                }
                if (this.signin_requested) {
                  this._signinDoneResolve();
                }
              }
              _newSigninPromiseIfNeeded() {
                if (!this.signin_requested) {
                  return;
                }
                if (this.signinDonePromise && !this.signinDonePromise.done) {
                  return;
                }
                const { promise, resolve, reject: _ } = flat_promise();
                promise.done = false;
                const setDone = () => {
                  promise.done = true;
                };
                promise.then(setDone).catch(setDone);
                this.signinDonePromise = promise;
                this._signinDoneResolve = resolve;
              }
            }
            class pusher_Pusher {
              static ready() {
                pusher_Pusher.isReady = true;
                for (var i = 0, l2 = pusher_Pusher.instances.length; i < l2; i++) {
                  pusher_Pusher.instances[i].connect();
                }
              }
              static getClientFeatures() {
                return keys(filterObject({ ws: runtime.Transports.ws }, function(t) {
                  return t.isSupported({});
                }));
              }
              constructor(app_key, options) {
                checkAppKey(app_key);
                validateOptions(options);
                this.key = app_key;
                this.config = getConfig2(options, this);
                this.channels = factory.createChannels();
                this.global_emitter = new dispatcher_Dispatcher();
                this.sessionID = runtime.randomInt(1e9);
                this.timeline = new timeline_Timeline(this.key, this.sessionID, {
                  cluster: this.config.cluster,
                  features: pusher_Pusher.getClientFeatures(),
                  params: this.config.timelineParams || {},
                  limit: 50,
                  level: timeline_level.INFO,
                  version: defaults.VERSION
                });
                if (this.config.enableStats) {
                  this.timelineSender = factory.createTimelineSender(this.timeline, {
                    host: this.config.statsHost,
                    path: "/timeline/v2/" + runtime.TimelineTransport.name
                  });
                }
                var getStrategy = (options2) => {
                  return runtime.getDefaultStrategy(this.config, options2, strategy_builder_defineTransport);
                };
                this.connection = factory.createConnectionManager(this.key, {
                  getStrategy,
                  timeline: this.timeline,
                  activityTimeout: this.config.activityTimeout,
                  pongTimeout: this.config.pongTimeout,
                  unavailableTimeout: this.config.unavailableTimeout,
                  useTLS: Boolean(this.config.useTLS)
                });
                this.connection.bind("connected", () => {
                  this.subscribeAll();
                  if (this.timelineSender) {
                    this.timelineSender.send(this.connection.isUsingTLS());
                  }
                });
                this.connection.bind("message", (event) => {
                  var eventName = event.event;
                  var internal = eventName.indexOf("pusher_internal:") === 0;
                  if (event.channel) {
                    var channel = this.channel(event.channel);
                    if (channel) {
                      channel.handleEvent(event);
                    }
                  }
                  if (!internal) {
                    this.global_emitter.emit(event.event, event.data);
                  }
                });
                this.connection.bind("connecting", () => {
                  this.channels.disconnect();
                });
                this.connection.bind("disconnected", () => {
                  this.channels.disconnect();
                });
                this.connection.bind("error", (err) => {
                  logger.warn(err);
                });
                pusher_Pusher.instances.push(this);
                this.timeline.info({ instances: pusher_Pusher.instances.length });
                this.user = new user_UserFacade(this);
                if (pusher_Pusher.isReady) {
                  this.connect();
                }
              }
              channel(name) {
                return this.channels.find(name);
              }
              allChannels() {
                return this.channels.all();
              }
              connect() {
                this.connection.connect();
                if (this.timelineSender) {
                  if (!this.timelineSenderTimer) {
                    var usingTLS = this.connection.isUsingTLS();
                    var timelineSender = this.timelineSender;
                    this.timelineSenderTimer = new timers_PeriodicTimer(6e4, function() {
                      timelineSender.send(usingTLS);
                    });
                  }
                }
              }
              disconnect() {
                this.connection.disconnect();
                if (this.timelineSenderTimer) {
                  this.timelineSenderTimer.ensureAborted();
                  this.timelineSenderTimer = null;
                }
              }
              bind(event_name, callback, context) {
                this.global_emitter.bind(event_name, callback, context);
                return this;
              }
              unbind(event_name, callback, context) {
                this.global_emitter.unbind(event_name, callback, context);
                return this;
              }
              bind_global(callback) {
                this.global_emitter.bind_global(callback);
                return this;
              }
              unbind_global(callback) {
                this.global_emitter.unbind_global(callback);
                return this;
              }
              unbind_all(callback) {
                this.global_emitter.unbind_all();
                return this;
              }
              subscribeAll() {
                var channelName;
                for (channelName in this.channels.channels) {
                  if (this.channels.channels.hasOwnProperty(channelName)) {
                    this.subscribe(channelName);
                  }
                }
              }
              subscribe(channel_name) {
                var channel = this.channels.add(channel_name, this);
                if (channel.subscriptionPending && channel.subscriptionCancelled) {
                  channel.reinstateSubscription();
                } else if (!channel.subscriptionPending && this.connection.state === "connected") {
                  channel.subscribe();
                }
                return channel;
              }
              unsubscribe(channel_name) {
                var channel = this.channels.find(channel_name);
                if (channel && channel.subscriptionPending) {
                  channel.cancelSubscription();
                } else {
                  channel = this.channels.remove(channel_name);
                  if (channel && channel.subscribed) {
                    channel.unsubscribe();
                  }
                }
              }
              send_event(event_name, data, channel) {
                return this.connection.send_event(event_name, data, channel);
              }
              shouldUseTLS() {
                return this.config.useTLS;
              }
              signin() {
                this.user.signin();
              }
            }
            pusher_Pusher.instances = [];
            pusher_Pusher.isReady = false;
            pusher_Pusher.logToConsole = false;
            pusher_Pusher.Runtime = runtime;
            pusher_Pusher.ScriptReceivers = runtime.ScriptReceivers;
            pusher_Pusher.DependenciesReceivers = runtime.DependenciesReceivers;
            pusher_Pusher.auth_callbacks = runtime.auth_callbacks;
            var core_pusher = __webpack_exports__["default"] = pusher_Pusher;
            function checkAppKey(key) {
              if (key === null || key === void 0) {
                throw "You must pass your app key when you instantiate Pusher.";
              }
            }
            runtime.setup(pusher_Pusher);
          })
          /******/
        ])
      );
    });
  }
});

// node_modules/@hotwired/turbo/dist/turbo.es2017-esm.js
var turbo_es2017_esm_exports = {};
__export(turbo_es2017_esm_exports, {
  FetchEnctype: () => FetchEnctype,
  FetchMethod: () => FetchMethod,
  FetchRequest: () => FetchRequest,
  FetchResponse: () => FetchResponse,
  FrameElement: () => FrameElement,
  FrameLoadingStyle: () => FrameLoadingStyle,
  FrameRenderer: () => FrameRenderer,
  PageRenderer: () => PageRenderer,
  PageSnapshot: () => PageSnapshot,
  StreamActions: () => StreamActions,
  StreamElement: () => StreamElement,
  StreamSourceElement: () => StreamSourceElement,
  cache: () => cache,
  clearCache: () => clearCache,
  config: () => config,
  connectStreamSource: () => connectStreamSource,
  disconnectStreamSource: () => disconnectStreamSource,
  fetch: () => fetchWithTurboHeaders,
  fetchEnctypeFromString: () => fetchEnctypeFromString,
  fetchMethodFromString: () => fetchMethodFromString,
  isSafe: () => isSafe,
  morphBodyElements: () => morphBodyElements,
  morphChildren: () => morphChildren,
  morphElements: () => morphElements,
  morphTurboFrameElements: () => morphTurboFrameElements,
  navigator: () => navigator$1,
  registerAdapter: () => registerAdapter,
  renderStreamMessage: () => renderStreamMessage,
  session: () => session,
  setConfirmMethod: () => setConfirmMethod,
  setFormMode: () => setFormMode,
  setProgressBarDelay: () => setProgressBarDelay,
  start: () => start,
  visit: () => visit
});
(function(prototype) {
  if (typeof prototype.requestSubmit == "function") return;
  prototype.requestSubmit = function(submitter2) {
    if (submitter2) {
      validateSubmitter(submitter2, this);
      submitter2.click();
    } else {
      submitter2 = document.createElement("input");
      submitter2.type = "submit";
      submitter2.hidden = true;
      this.appendChild(submitter2);
      submitter2.click();
      this.removeChild(submitter2);
    }
  };
  function validateSubmitter(submitter2, form) {
    submitter2 instanceof HTMLElement || raise(TypeError, "parameter 1 is not of type 'HTMLElement'");
    submitter2.type == "submit" || raise(TypeError, "The specified element is not a submit button");
    submitter2.form == form || raise(DOMException, "The specified element is not owned by this form element", "NotFoundError");
  }
  function raise(errorConstructor, message, name) {
    throw new errorConstructor("Failed to execute 'requestSubmit' on 'HTMLFormElement': " + message + ".", name);
  }
})(HTMLFormElement.prototype);
var submittersByForm = /* @__PURE__ */ new WeakMap();
function findSubmitterFromClickTarget(target) {
  const element = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  const candidate = element ? element.closest("input, button") : null;
  return candidate?.type == "submit" ? candidate : null;
}
function clickCaptured(event) {
  const submitter2 = findSubmitterFromClickTarget(event.target);
  if (submitter2 && submitter2.form) {
    submittersByForm.set(submitter2.form, submitter2);
  }
}
(function() {
  if ("submitter" in Event.prototype) return;
  let prototype = window.Event.prototype;
  if ("SubmitEvent" in window) {
    const prototypeOfSubmitEvent = window.SubmitEvent.prototype;
    if (/Apple Computer/.test(navigator.vendor) && !("submitter" in prototypeOfSubmitEvent)) {
      prototype = prototypeOfSubmitEvent;
    } else {
      return;
    }
  }
  addEventListener("click", clickCaptured, true);
  Object.defineProperty(prototype, "submitter", {
    get() {
      if (this.type == "submit" && this.target instanceof HTMLFormElement) {
        return submittersByForm.get(this.target);
      }
    }
  });
})();
var FrameLoadingStyle = {
  eager: "eager",
  lazy: "lazy"
};
var FrameElement = class _FrameElement extends HTMLElement {
  static delegateConstructor = void 0;
  loaded = Promise.resolve();
  static get observedAttributes() {
    return ["disabled", "loading", "src"];
  }
  constructor() {
    super();
    this.delegate = new _FrameElement.delegateConstructor(this);
  }
  connectedCallback() {
    this.delegate.connect();
  }
  disconnectedCallback() {
    this.delegate.disconnect();
  }
  reload() {
    return this.delegate.sourceURLReloaded();
  }
  attributeChangedCallback(name) {
    if (name == "loading") {
      this.delegate.loadingStyleChanged();
    } else if (name == "src") {
      this.delegate.sourceURLChanged();
    } else if (name == "disabled") {
      this.delegate.disabledChanged();
    }
  }
  /**
   * Gets the URL to lazily load source HTML from
   */
  get src() {
    return this.getAttribute("src");
  }
  /**
   * Sets the URL to lazily load source HTML from
   */
  set src(value) {
    if (value) {
      this.setAttribute("src", value);
    } else {
      this.removeAttribute("src");
    }
  }
  /**
   * Gets the refresh mode for the frame.
   */
  get refresh() {
    return this.getAttribute("refresh");
  }
  /**
   * Sets the refresh mode for the frame.
   */
  set refresh(value) {
    if (value) {
      this.setAttribute("refresh", value);
    } else {
      this.removeAttribute("refresh");
    }
  }
  get shouldReloadWithMorph() {
    return this.src && this.refresh === "morph";
  }
  /**
   * Determines if the element is loading
   */
  get loading() {
    return frameLoadingStyleFromString(this.getAttribute("loading") || "");
  }
  /**
   * Sets the value of if the element is loading
   */
  set loading(value) {
    if (value) {
      this.setAttribute("loading", value);
    } else {
      this.removeAttribute("loading");
    }
  }
  /**
   * Gets the disabled state of the frame.
   *
   * If disabled, no requests will be intercepted by the frame.
   */
  get disabled() {
    return this.hasAttribute("disabled");
  }
  /**
   * Sets the disabled state of the frame.
   *
   * If disabled, no requests will be intercepted by the frame.
   */
  set disabled(value) {
    if (value) {
      this.setAttribute("disabled", "");
    } else {
      this.removeAttribute("disabled");
    }
  }
  /**
   * Gets the autoscroll state of the frame.
   *
   * If true, the frame will be scrolled into view automatically on update.
   */
  get autoscroll() {
    return this.hasAttribute("autoscroll");
  }
  /**
   * Sets the autoscroll state of the frame.
   *
   * If true, the frame will be scrolled into view automatically on update.
   */
  set autoscroll(value) {
    if (value) {
      this.setAttribute("autoscroll", "");
    } else {
      this.removeAttribute("autoscroll");
    }
  }
  /**
   * Determines if the element has finished loading
   */
  get complete() {
    return !this.delegate.isLoading;
  }
  /**
   * Gets the active state of the frame.
   *
   * If inactive, source changes will not be observed.
   */
  get isActive() {
    return this.ownerDocument === document && !this.isPreview;
  }
  /**
   * Sets the active state of the frame.
   *
   * If inactive, source changes will not be observed.
   */
  get isPreview() {
    return this.ownerDocument?.documentElement?.hasAttribute("data-turbo-preview");
  }
};
function frameLoadingStyleFromString(style) {
  switch (style.toLowerCase()) {
    case "lazy":
      return FrameLoadingStyle.lazy;
    default:
      return FrameLoadingStyle.eager;
  }
}
var drive = {
  enabled: true,
  progressBarDelay: 500,
  unvisitableExtensions: /* @__PURE__ */ new Set(
    [
      ".7z",
      ".aac",
      ".apk",
      ".avi",
      ".bmp",
      ".bz2",
      ".css",
      ".csv",
      ".deb",
      ".dmg",
      ".doc",
      ".docx",
      ".exe",
      ".gif",
      ".gz",
      ".heic",
      ".heif",
      ".ico",
      ".iso",
      ".jpeg",
      ".jpg",
      ".js",
      ".json",
      ".m4a",
      ".mkv",
      ".mov",
      ".mp3",
      ".mp4",
      ".mpeg",
      ".mpg",
      ".msi",
      ".ogg",
      ".ogv",
      ".pdf",
      ".pkg",
      ".png",
      ".ppt",
      ".pptx",
      ".rar",
      ".rtf",
      ".svg",
      ".tar",
      ".tif",
      ".tiff",
      ".txt",
      ".wav",
      ".webm",
      ".webp",
      ".wma",
      ".wmv",
      ".xls",
      ".xlsx",
      ".xml",
      ".zip"
    ]
  )
};
function activateScriptElement(element) {
  if (element.getAttribute("data-turbo-eval") == "false") {
    return element;
  } else {
    const createdScriptElement = document.createElement("script");
    const cspNonce = getCspNonce();
    if (cspNonce) {
      createdScriptElement.nonce = cspNonce;
    }
    createdScriptElement.textContent = element.textContent;
    createdScriptElement.async = false;
    copyElementAttributes(createdScriptElement, element);
    return createdScriptElement;
  }
}
function copyElementAttributes(destinationElement, sourceElement) {
  for (const { name, value } of sourceElement.attributes) {
    destinationElement.setAttribute(name, value);
  }
}
function createDocumentFragment(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  return template.content;
}
function dispatch(eventName, { target, cancelable, detail } = {}) {
  const event = new CustomEvent(eventName, {
    cancelable,
    bubbles: true,
    composed: true,
    detail
  });
  if (target && target.isConnected) {
    target.dispatchEvent(event);
  } else {
    document.documentElement.dispatchEvent(event);
  }
  return event;
}
function cancelEvent(event) {
  event.preventDefault();
  event.stopImmediatePropagation();
}
function nextRepaint() {
  if (document.visibilityState === "hidden") {
    return nextEventLoopTick();
  } else {
    return nextAnimationFrame();
  }
}
function nextAnimationFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}
function nextEventLoopTick() {
  return new Promise((resolve) => setTimeout(() => resolve(), 0));
}
function nextMicrotask() {
  return Promise.resolve();
}
function parseHTMLDocument(html = "") {
  return new DOMParser().parseFromString(html, "text/html");
}
function unindent(strings, ...values) {
  const lines = interpolate(strings, values).replace(/^\n/, "").split("\n");
  const match = lines[0].match(/^\s+/);
  const indent = match ? match[0].length : 0;
  return lines.map((line) => line.slice(indent)).join("\n");
}
function interpolate(strings, values) {
  return strings.reduce((result, string, i) => {
    const value = values[i] == void 0 ? "" : values[i];
    return result + string + value;
  }, "");
}
function uuid() {
  return Array.from({ length: 36 }).map((_, i) => {
    if (i == 8 || i == 13 || i == 18 || i == 23) {
      return "-";
    } else if (i == 14) {
      return "4";
    } else if (i == 19) {
      return (Math.floor(Math.random() * 4) + 8).toString(16);
    } else {
      return Math.floor(Math.random() * 15).toString(16);
    }
  }).join("");
}
function getAttribute(attributeName, ...elements) {
  for (const value of elements.map((element) => element?.getAttribute(attributeName))) {
    if (typeof value == "string") return value;
  }
  return null;
}
function hasAttribute(attributeName, ...elements) {
  return elements.some((element) => element && element.hasAttribute(attributeName));
}
function markAsBusy(...elements) {
  for (const element of elements) {
    if (element.localName == "turbo-frame") {
      element.setAttribute("busy", "");
    }
    element.setAttribute("aria-busy", "true");
  }
}
function clearBusyState(...elements) {
  for (const element of elements) {
    if (element.localName == "turbo-frame") {
      element.removeAttribute("busy");
    }
    element.removeAttribute("aria-busy");
  }
}
function waitForLoad(element, timeoutInMilliseconds = 2e3) {
  return new Promise((resolve) => {
    const onComplete = () => {
      element.removeEventListener("error", onComplete);
      element.removeEventListener("load", onComplete);
      resolve();
    };
    element.addEventListener("load", onComplete, { once: true });
    element.addEventListener("error", onComplete, { once: true });
    setTimeout(resolve, timeoutInMilliseconds);
  });
}
function getHistoryMethodForAction(action) {
  switch (action) {
    case "replace":
      return history.replaceState;
    case "advance":
    case "restore":
      return history.pushState;
  }
}
function isAction(action) {
  return action == "advance" || action == "replace" || action == "restore";
}
function getVisitAction(...elements) {
  const action = getAttribute("data-turbo-action", ...elements);
  return isAction(action) ? action : null;
}
function getMetaElement(name) {
  return document.querySelector(`meta[name="${name}"]`);
}
function getMetaContent(name) {
  const element = getMetaElement(name);
  return element && element.content;
}
function getCspNonce() {
  const element = getMetaElement("csp-nonce");
  if (element) {
    const { nonce, content } = element;
    return nonce == "" ? content : nonce;
  }
}
function setMetaContent(name, content) {
  let element = getMetaElement(name);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute("name", name);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
  return element;
}
function findClosestRecursively(element, selector) {
  if (element instanceof Element) {
    return element.closest(selector) || findClosestRecursively(element.assignedSlot || element.getRootNode()?.host, selector);
  }
}
function elementIsFocusable(element) {
  const inertDisabledOrHidden = "[inert], :disabled, [hidden], details:not([open]), dialog:not([open])";
  return !!element && element.closest(inertDisabledOrHidden) == null && typeof element.focus == "function";
}
function queryAutofocusableElement(elementOrDocumentFragment) {
  return Array.from(elementOrDocumentFragment.querySelectorAll("[autofocus]")).find(elementIsFocusable);
}
async function around(callback, reader) {
  const before = reader();
  callback();
  await nextAnimationFrame();
  const after = reader();
  return [before, after];
}
function doesNotTargetIFrame(name) {
  if (name === "_blank") {
    return false;
  } else if (name) {
    for (const element of document.getElementsByName(name)) {
      if (element instanceof HTMLIFrameElement) return false;
    }
    return true;
  } else {
    return true;
  }
}
function findLinkFromClickTarget(target) {
  const link = findClosestRecursively(target, "a[href], a[xlink\\:href]");
  if (!link) return null;
  if (link.hasAttribute("download")) return null;
  if (link.hasAttribute("target") && link.target !== "_self") return null;
  return link;
}
function getLocationForLink(link) {
  return expandURL(link.getAttribute("href") || "");
}
function debounce(fn, delay) {
  let timeoutId = null;
  return (...args) => {
    const callback = () => fn.apply(this, args);
    clearTimeout(timeoutId);
    timeoutId = setTimeout(callback, delay);
  };
}
var submitter = {
  "aria-disabled": {
    beforeSubmit: (submitter2) => {
      submitter2.setAttribute("aria-disabled", "true");
      submitter2.addEventListener("click", cancelEvent);
    },
    afterSubmit: (submitter2) => {
      submitter2.removeAttribute("aria-disabled");
      submitter2.removeEventListener("click", cancelEvent);
    }
  },
  "disabled": {
    beforeSubmit: (submitter2) => submitter2.disabled = true,
    afterSubmit: (submitter2) => submitter2.disabled = false
  }
};
var Config = class {
  #submitter = null;
  constructor(config2) {
    Object.assign(this, config2);
  }
  get submitter() {
    return this.#submitter;
  }
  set submitter(value) {
    this.#submitter = submitter[value] || value;
  }
};
var forms = new Config({
  mode: "on",
  submitter: "disabled"
});
var config = {
  drive,
  forms
};
function expandURL(locatable) {
  return new URL(locatable.toString(), document.baseURI);
}
function getAnchor(url) {
  let anchorMatch;
  if (url.hash) {
    return url.hash.slice(1);
  } else if (anchorMatch = url.href.match(/#(.*)$/)) {
    return anchorMatch[1];
  }
}
function getAction$1(form, submitter2) {
  const action = submitter2?.getAttribute("formaction") || form.getAttribute("action") || form.action;
  return expandURL(action);
}
function getExtension(url) {
  return (getLastPathComponent(url).match(/\.[^.]*$/) || [])[0] || "";
}
function isPrefixedBy(baseURL, url) {
  const prefix = addTrailingSlash(url.origin + url.pathname);
  return addTrailingSlash(baseURL.href) === prefix || baseURL.href.startsWith(prefix);
}
function locationIsVisitable(location2, rootLocation) {
  return isPrefixedBy(location2, rootLocation) && !config.drive.unvisitableExtensions.has(getExtension(location2));
}
function getRequestURL(url) {
  const anchor = getAnchor(url);
  return anchor != null ? url.href.slice(0, -(anchor.length + 1)) : url.href;
}
function toCacheKey(url) {
  return getRequestURL(url);
}
function urlsAreEqual(left, right) {
  return expandURL(left).href == expandURL(right).href;
}
function getPathComponents(url) {
  return url.pathname.split("/").slice(1);
}
function getLastPathComponent(url) {
  return getPathComponents(url).slice(-1)[0];
}
function addTrailingSlash(value) {
  return value.endsWith("/") ? value : value + "/";
}
var FetchResponse = class {
  constructor(response) {
    this.response = response;
  }
  get succeeded() {
    return this.response.ok;
  }
  get failed() {
    return !this.succeeded;
  }
  get clientError() {
    return this.statusCode >= 400 && this.statusCode <= 499;
  }
  get serverError() {
    return this.statusCode >= 500 && this.statusCode <= 599;
  }
  get redirected() {
    return this.response.redirected;
  }
  get location() {
    return expandURL(this.response.url);
  }
  get isHTML() {
    return this.contentType && this.contentType.match(/^(?:text\/([^\s;,]+\b)?html|application\/xhtml\+xml)\b/);
  }
  get statusCode() {
    return this.response.status;
  }
  get contentType() {
    return this.header("Content-Type");
  }
  get responseText() {
    return this.response.clone().text();
  }
  get responseHTML() {
    if (this.isHTML) {
      return this.response.clone().text();
    } else {
      return Promise.resolve(void 0);
    }
  }
  header(name) {
    return this.response.headers.get(name);
  }
};
var LimitedSet = class extends Set {
  constructor(maxSize) {
    super();
    this.maxSize = maxSize;
  }
  add(value) {
    if (this.size >= this.maxSize) {
      const iterator = this.values();
      const oldestValue = iterator.next().value;
      this.delete(oldestValue);
    }
    super.add(value);
  }
};
var recentRequests = new LimitedSet(20);
function fetchWithTurboHeaders(url, options = {}) {
  const modifiedHeaders = new Headers(options.headers || {});
  const requestUID = uuid();
  recentRequests.add(requestUID);
  modifiedHeaders.append("X-Turbo-Request-Id", requestUID);
  return window.fetch(url, {
    ...options,
    headers: modifiedHeaders
  });
}
function fetchMethodFromString(method) {
  switch (method.toLowerCase()) {
    case "get":
      return FetchMethod.get;
    case "post":
      return FetchMethod.post;
    case "put":
      return FetchMethod.put;
    case "patch":
      return FetchMethod.patch;
    case "delete":
      return FetchMethod.delete;
  }
}
var FetchMethod = {
  get: "get",
  post: "post",
  put: "put",
  patch: "patch",
  delete: "delete"
};
function fetchEnctypeFromString(encoding) {
  switch (encoding.toLowerCase()) {
    case FetchEnctype.multipart:
      return FetchEnctype.multipart;
    case FetchEnctype.plain:
      return FetchEnctype.plain;
    default:
      return FetchEnctype.urlEncoded;
  }
}
var FetchEnctype = {
  urlEncoded: "application/x-www-form-urlencoded",
  multipart: "multipart/form-data",
  plain: "text/plain"
};
var FetchRequest = class {
  abortController = new AbortController();
  #resolveRequestPromise = (_value) => {
  };
  constructor(delegate, method, location2, requestBody = new URLSearchParams(), target = null, enctype = FetchEnctype.urlEncoded) {
    const [url, body] = buildResourceAndBody(expandURL(location2), method, requestBody, enctype);
    this.delegate = delegate;
    this.url = url;
    this.target = target;
    this.fetchOptions = {
      credentials: "same-origin",
      redirect: "follow",
      method: method.toUpperCase(),
      headers: { ...this.defaultHeaders },
      body,
      signal: this.abortSignal,
      referrer: this.delegate.referrer?.href
    };
    this.enctype = enctype;
  }
  get method() {
    return this.fetchOptions.method;
  }
  set method(value) {
    const fetchBody = this.isSafe ? this.url.searchParams : this.fetchOptions.body || new FormData();
    const fetchMethod = fetchMethodFromString(value) || FetchMethod.get;
    this.url.search = "";
    const [url, body] = buildResourceAndBody(this.url, fetchMethod, fetchBody, this.enctype);
    this.url = url;
    this.fetchOptions.body = body;
    this.fetchOptions.method = fetchMethod.toUpperCase();
  }
  get headers() {
    return this.fetchOptions.headers;
  }
  set headers(value) {
    this.fetchOptions.headers = value;
  }
  get body() {
    if (this.isSafe) {
      return this.url.searchParams;
    } else {
      return this.fetchOptions.body;
    }
  }
  set body(value) {
    this.fetchOptions.body = value;
  }
  get location() {
    return this.url;
  }
  get params() {
    return this.url.searchParams;
  }
  get entries() {
    return this.body ? Array.from(this.body.entries()) : [];
  }
  cancel() {
    this.abortController.abort();
  }
  async perform() {
    const { fetchOptions } = this;
    this.delegate.prepareRequest(this);
    const event = await this.#allowRequestToBeIntercepted(fetchOptions);
    try {
      this.delegate.requestStarted(this);
      if (event.detail.fetchRequest) {
        this.response = event.detail.fetchRequest.response;
      } else {
        this.response = fetchWithTurboHeaders(this.url.href, fetchOptions);
      }
      const response = await this.response;
      return await this.receive(response);
    } catch (error2) {
      if (error2.name !== "AbortError") {
        if (this.#willDelegateErrorHandling(error2)) {
          this.delegate.requestErrored(this, error2);
        }
        throw error2;
      }
    } finally {
      this.delegate.requestFinished(this);
    }
  }
  async receive(response) {
    const fetchResponse = new FetchResponse(response);
    const event = dispatch("turbo:before-fetch-response", {
      cancelable: true,
      detail: { fetchResponse },
      target: this.target
    });
    if (event.defaultPrevented) {
      this.delegate.requestPreventedHandlingResponse(this, fetchResponse);
    } else if (fetchResponse.succeeded) {
      this.delegate.requestSucceededWithResponse(this, fetchResponse);
    } else {
      this.delegate.requestFailedWithResponse(this, fetchResponse);
    }
    return fetchResponse;
  }
  get defaultHeaders() {
    return {
      Accept: "text/html, application/xhtml+xml"
    };
  }
  get isSafe() {
    return isSafe(this.method);
  }
  get abortSignal() {
    return this.abortController.signal;
  }
  acceptResponseType(mimeType) {
    this.headers["Accept"] = [mimeType, this.headers["Accept"]].join(", ");
  }
  async #allowRequestToBeIntercepted(fetchOptions) {
    const requestInterception = new Promise((resolve) => this.#resolveRequestPromise = resolve);
    const event = dispatch("turbo:before-fetch-request", {
      cancelable: true,
      detail: {
        fetchOptions,
        url: this.url,
        resume: this.#resolveRequestPromise
      },
      target: this.target
    });
    this.url = event.detail.url;
    if (event.defaultPrevented) await requestInterception;
    return event;
  }
  #willDelegateErrorHandling(error2) {
    const event = dispatch("turbo:fetch-request-error", {
      target: this.target,
      cancelable: true,
      detail: { request: this, error: error2 }
    });
    return !event.defaultPrevented;
  }
};
function isSafe(fetchMethod) {
  return fetchMethodFromString(fetchMethod) == FetchMethod.get;
}
function buildResourceAndBody(resource, method, requestBody, enctype) {
  const searchParams = Array.from(requestBody).length > 0 ? new URLSearchParams(entriesExcludingFiles(requestBody)) : resource.searchParams;
  if (isSafe(method)) {
    return [mergeIntoURLSearchParams(resource, searchParams), null];
  } else if (enctype == FetchEnctype.urlEncoded) {
    return [resource, searchParams];
  } else {
    return [resource, requestBody];
  }
}
function entriesExcludingFiles(requestBody) {
  const entries = [];
  for (const [name, value] of requestBody) {
    if (value instanceof File) continue;
    else entries.push([name, value]);
  }
  return entries;
}
function mergeIntoURLSearchParams(url, requestBody) {
  const searchParams = new URLSearchParams(entriesExcludingFiles(requestBody));
  url.search = searchParams.toString();
  return url;
}
var AppearanceObserver = class {
  started = false;
  constructor(delegate, element) {
    this.delegate = delegate;
    this.element = element;
    this.intersectionObserver = new IntersectionObserver(this.intersect);
  }
  start() {
    if (!this.started) {
      this.started = true;
      this.intersectionObserver.observe(this.element);
    }
  }
  stop() {
    if (this.started) {
      this.started = false;
      this.intersectionObserver.unobserve(this.element);
    }
  }
  intersect = (entries) => {
    const lastEntry = entries.slice(-1)[0];
    if (lastEntry?.isIntersecting) {
      this.delegate.elementAppearedInViewport(this.element);
    }
  };
};
var StreamMessage = class {
  static contentType = "text/vnd.turbo-stream.html";
  static wrap(message) {
    if (typeof message == "string") {
      return new this(createDocumentFragment(message));
    } else {
      return message;
    }
  }
  constructor(fragment) {
    this.fragment = importStreamElements(fragment);
  }
};
function importStreamElements(fragment) {
  for (const element of fragment.querySelectorAll("turbo-stream")) {
    const streamElement = document.importNode(element, true);
    for (const inertScriptElement of streamElement.templateElement.content.querySelectorAll("script")) {
      inertScriptElement.replaceWith(activateScriptElement(inertScriptElement));
    }
    element.replaceWith(streamElement);
  }
  return fragment;
}
var PREFETCH_DELAY = 100;
var PrefetchCache = class {
  #prefetchTimeout = null;
  #prefetched = null;
  get(url) {
    if (this.#prefetched && this.#prefetched.url === url && this.#prefetched.expire > Date.now()) {
      return this.#prefetched.request;
    }
  }
  setLater(url, request, ttl) {
    this.clear();
    this.#prefetchTimeout = setTimeout(() => {
      request.perform();
      this.set(url, request, ttl);
      this.#prefetchTimeout = null;
    }, PREFETCH_DELAY);
  }
  set(url, request, ttl) {
    this.#prefetched = { url, request, expire: new Date((/* @__PURE__ */ new Date()).getTime() + ttl) };
  }
  clear() {
    if (this.#prefetchTimeout) clearTimeout(this.#prefetchTimeout);
    this.#prefetched = null;
  }
};
var cacheTtl = 10 * 1e3;
var prefetchCache = new PrefetchCache();
var FormSubmissionState = {
  initialized: "initialized",
  requesting: "requesting",
  waiting: "waiting",
  receiving: "receiving",
  stopping: "stopping",
  stopped: "stopped"
};
var FormSubmission = class _FormSubmission {
  state = FormSubmissionState.initialized;
  static confirmMethod(message) {
    return Promise.resolve(confirm(message));
  }
  constructor(delegate, formElement, submitter2, mustRedirect = false) {
    const method = getMethod(formElement, submitter2);
    const action = getAction(getFormAction(formElement, submitter2), method);
    const body = buildFormData(formElement, submitter2);
    const enctype = getEnctype(formElement, submitter2);
    this.delegate = delegate;
    this.formElement = formElement;
    this.submitter = submitter2;
    this.fetchRequest = new FetchRequest(this, method, action, body, formElement, enctype);
    this.mustRedirect = mustRedirect;
  }
  get method() {
    return this.fetchRequest.method;
  }
  set method(value) {
    this.fetchRequest.method = value;
  }
  get action() {
    return this.fetchRequest.url.toString();
  }
  set action(value) {
    this.fetchRequest.url = expandURL(value);
  }
  get body() {
    return this.fetchRequest.body;
  }
  get enctype() {
    return this.fetchRequest.enctype;
  }
  get isSafe() {
    return this.fetchRequest.isSafe;
  }
  get location() {
    return this.fetchRequest.url;
  }
  // The submission process
  async start() {
    const { initialized: initialized2, requesting } = FormSubmissionState;
    const confirmationMessage = getAttribute("data-turbo-confirm", this.submitter, this.formElement);
    if (typeof confirmationMessage === "string") {
      const confirmMethod = typeof config.forms.confirm === "function" ? config.forms.confirm : _FormSubmission.confirmMethod;
      const answer = await confirmMethod(confirmationMessage, this.formElement, this.submitter);
      if (!answer) {
        return;
      }
    }
    if (this.state == initialized2) {
      this.state = requesting;
      return this.fetchRequest.perform();
    }
  }
  stop() {
    const { stopping, stopped } = FormSubmissionState;
    if (this.state != stopping && this.state != stopped) {
      this.state = stopping;
      this.fetchRequest.cancel();
      return true;
    }
  }
  // Fetch request delegate
  prepareRequest(request) {
    if (!request.isSafe) {
      const token = getCookieValue(getMetaContent("csrf-param")) || getMetaContent("csrf-token");
      if (token) {
        request.headers["X-CSRF-Token"] = token;
      }
    }
    if (this.requestAcceptsTurboStreamResponse(request)) {
      request.acceptResponseType(StreamMessage.contentType);
    }
  }
  requestStarted(_request) {
    this.state = FormSubmissionState.waiting;
    if (this.submitter) config.forms.submitter.beforeSubmit(this.submitter);
    this.setSubmitsWith();
    markAsBusy(this.formElement);
    dispatch("turbo:submit-start", {
      target: this.formElement,
      detail: { formSubmission: this }
    });
    this.delegate.formSubmissionStarted(this);
  }
  requestPreventedHandlingResponse(request, response) {
    prefetchCache.clear();
    this.result = { success: response.succeeded, fetchResponse: response };
  }
  requestSucceededWithResponse(request, response) {
    if (response.clientError || response.serverError) {
      this.delegate.formSubmissionFailedWithResponse(this, response);
      return;
    }
    prefetchCache.clear();
    if (this.requestMustRedirect(request) && responseSucceededWithoutRedirect(response)) {
      const error2 = new Error("Form responses must redirect to another location");
      this.delegate.formSubmissionErrored(this, error2);
    } else {
      this.state = FormSubmissionState.receiving;
      this.result = { success: true, fetchResponse: response };
      this.delegate.formSubmissionSucceededWithResponse(this, response);
    }
  }
  requestFailedWithResponse(request, response) {
    this.result = { success: false, fetchResponse: response };
    this.delegate.formSubmissionFailedWithResponse(this, response);
  }
  requestErrored(request, error2) {
    this.result = { success: false, error: error2 };
    this.delegate.formSubmissionErrored(this, error2);
  }
  requestFinished(_request) {
    this.state = FormSubmissionState.stopped;
    if (this.submitter) config.forms.submitter.afterSubmit(this.submitter);
    this.resetSubmitterText();
    clearBusyState(this.formElement);
    dispatch("turbo:submit-end", {
      target: this.formElement,
      detail: { formSubmission: this, ...this.result }
    });
    this.delegate.formSubmissionFinished(this);
  }
  // Private
  setSubmitsWith() {
    if (!this.submitter || !this.submitsWith) return;
    if (this.submitter.matches("button")) {
      this.originalSubmitText = this.submitter.innerHTML;
      this.submitter.innerHTML = this.submitsWith;
    } else if (this.submitter.matches("input")) {
      const input = this.submitter;
      this.originalSubmitText = input.value;
      input.value = this.submitsWith;
    }
  }
  resetSubmitterText() {
    if (!this.submitter || !this.originalSubmitText) return;
    if (this.submitter.matches("button")) {
      this.submitter.innerHTML = this.originalSubmitText;
    } else if (this.submitter.matches("input")) {
      const input = this.submitter;
      input.value = this.originalSubmitText;
    }
  }
  requestMustRedirect(request) {
    return !request.isSafe && this.mustRedirect;
  }
  requestAcceptsTurboStreamResponse(request) {
    return !request.isSafe || hasAttribute("data-turbo-stream", this.submitter, this.formElement);
  }
  get submitsWith() {
    return this.submitter?.getAttribute("data-turbo-submits-with");
  }
};
function buildFormData(formElement, submitter2) {
  const formData = new FormData(formElement);
  const name = submitter2?.getAttribute("name");
  const value = submitter2?.getAttribute("value");
  if (name) {
    formData.append(name, value || "");
  }
  return formData;
}
function getCookieValue(cookieName) {
  if (cookieName != null) {
    const cookies = document.cookie ? document.cookie.split("; ") : [];
    const cookie = cookies.find((cookie2) => cookie2.startsWith(cookieName));
    if (cookie) {
      const value = cookie.split("=").slice(1).join("=");
      return value ? decodeURIComponent(value) : void 0;
    }
  }
}
function responseSucceededWithoutRedirect(response) {
  return response.statusCode == 200 && !response.redirected;
}
function getFormAction(formElement, submitter2) {
  const formElementAction = typeof formElement.action === "string" ? formElement.action : null;
  if (submitter2?.hasAttribute("formaction")) {
    return submitter2.getAttribute("formaction") || "";
  } else {
    return formElement.getAttribute("action") || formElementAction || "";
  }
}
function getAction(formAction, fetchMethod) {
  const action = expandURL(formAction);
  if (isSafe(fetchMethod)) {
    action.search = "";
  }
  return action;
}
function getMethod(formElement, submitter2) {
  const method = submitter2?.getAttribute("formmethod") || formElement.getAttribute("method") || "";
  return fetchMethodFromString(method.toLowerCase()) || FetchMethod.get;
}
function getEnctype(formElement, submitter2) {
  return fetchEnctypeFromString(submitter2?.getAttribute("formenctype") || formElement.enctype);
}
var Snapshot = class {
  constructor(element) {
    this.element = element;
  }
  get activeElement() {
    return this.element.ownerDocument.activeElement;
  }
  get children() {
    return [...this.element.children];
  }
  hasAnchor(anchor) {
    return this.getElementForAnchor(anchor) != null;
  }
  getElementForAnchor(anchor) {
    return anchor ? this.element.querySelector(`[id='${anchor}'], a[name='${anchor}']`) : null;
  }
  get isConnected() {
    return this.element.isConnected;
  }
  get firstAutofocusableElement() {
    return queryAutofocusableElement(this.element);
  }
  get permanentElements() {
    return queryPermanentElementsAll(this.element);
  }
  getPermanentElementById(id) {
    return getPermanentElementById(this.element, id);
  }
  getPermanentElementMapForSnapshot(snapshot) {
    const permanentElementMap = {};
    for (const currentPermanentElement of this.permanentElements) {
      const { id } = currentPermanentElement;
      const newPermanentElement = snapshot.getPermanentElementById(id);
      if (newPermanentElement) {
        permanentElementMap[id] = [currentPermanentElement, newPermanentElement];
      }
    }
    return permanentElementMap;
  }
};
function getPermanentElementById(node, id) {
  return node.querySelector(`#${id}[data-turbo-permanent]`);
}
function queryPermanentElementsAll(node) {
  return node.querySelectorAll("[id][data-turbo-permanent]");
}
var FormSubmitObserver = class {
  started = false;
  constructor(delegate, eventTarget) {
    this.delegate = delegate;
    this.eventTarget = eventTarget;
  }
  start() {
    if (!this.started) {
      this.eventTarget.addEventListener("submit", this.submitCaptured, true);
      this.started = true;
    }
  }
  stop() {
    if (this.started) {
      this.eventTarget.removeEventListener("submit", this.submitCaptured, true);
      this.started = false;
    }
  }
  submitCaptured = () => {
    this.eventTarget.removeEventListener("submit", this.submitBubbled, false);
    this.eventTarget.addEventListener("submit", this.submitBubbled, false);
  };
  submitBubbled = (event) => {
    if (!event.defaultPrevented) {
      const form = event.target instanceof HTMLFormElement ? event.target : void 0;
      const submitter2 = event.submitter || void 0;
      if (form && submissionDoesNotDismissDialog(form, submitter2) && submissionDoesNotTargetIFrame(form, submitter2) && this.delegate.willSubmitForm(form, submitter2)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.delegate.formSubmitted(form, submitter2);
      }
    }
  };
};
function submissionDoesNotDismissDialog(form, submitter2) {
  const method = submitter2?.getAttribute("formmethod") || form.getAttribute("method");
  return method != "dialog";
}
function submissionDoesNotTargetIFrame(form, submitter2) {
  const target = submitter2?.getAttribute("formtarget") || form.getAttribute("target");
  return doesNotTargetIFrame(target);
}
var View = class {
  #resolveRenderPromise = (_value) => {
  };
  #resolveInterceptionPromise = (_value) => {
  };
  constructor(delegate, element) {
    this.delegate = delegate;
    this.element = element;
  }
  // Scrolling
  scrollToAnchor(anchor) {
    const element = this.snapshot.getElementForAnchor(anchor);
    if (element) {
      this.focusElement(element);
      this.scrollToElement(element);
    } else {
      this.scrollToPosition({ x: 0, y: 0 });
    }
  }
  scrollToAnchorFromLocation(location2) {
    this.scrollToAnchor(getAnchor(location2));
  }
  scrollToElement(element) {
    element.scrollIntoView();
  }
  focusElement(element) {
    if (element instanceof HTMLElement) {
      if (element.hasAttribute("tabindex")) {
        element.focus();
      } else {
        element.setAttribute("tabindex", "-1");
        element.focus();
        element.removeAttribute("tabindex");
      }
    }
  }
  scrollToPosition({ x, y }) {
    this.scrollRoot.scrollTo(x, y);
  }
  scrollToTop() {
    this.scrollToPosition({ x: 0, y: 0 });
  }
  get scrollRoot() {
    return window;
  }
  // Rendering
  async render(renderer) {
    const { isPreview, shouldRender, willRender, newSnapshot: snapshot } = renderer;
    const shouldInvalidate = willRender;
    if (shouldRender) {
      try {
        this.renderPromise = new Promise((resolve) => this.#resolveRenderPromise = resolve);
        this.renderer = renderer;
        await this.prepareToRenderSnapshot(renderer);
        const renderInterception = new Promise((resolve) => this.#resolveInterceptionPromise = resolve);
        const options = { resume: this.#resolveInterceptionPromise, render: this.renderer.renderElement, renderMethod: this.renderer.renderMethod };
        const immediateRender = this.delegate.allowsImmediateRender(snapshot, options);
        if (!immediateRender) await renderInterception;
        await this.renderSnapshot(renderer);
        this.delegate.viewRenderedSnapshot(snapshot, isPreview, this.renderer.renderMethod);
        this.delegate.preloadOnLoadLinksForView(this.element);
        this.finishRenderingSnapshot(renderer);
      } finally {
        delete this.renderer;
        this.#resolveRenderPromise(void 0);
        delete this.renderPromise;
      }
    } else if (shouldInvalidate) {
      this.invalidate(renderer.reloadReason);
    }
  }
  invalidate(reason) {
    this.delegate.viewInvalidated(reason);
  }
  async prepareToRenderSnapshot(renderer) {
    this.markAsPreview(renderer.isPreview);
    await renderer.prepareToRender();
  }
  markAsPreview(isPreview) {
    if (isPreview) {
      this.element.setAttribute("data-turbo-preview", "");
    } else {
      this.element.removeAttribute("data-turbo-preview");
    }
  }
  markVisitDirection(direction) {
    this.element.setAttribute("data-turbo-visit-direction", direction);
  }
  unmarkVisitDirection() {
    this.element.removeAttribute("data-turbo-visit-direction");
  }
  async renderSnapshot(renderer) {
    await renderer.render();
  }
  finishRenderingSnapshot(renderer) {
    renderer.finishRendering();
  }
};
var FrameView = class extends View {
  missing() {
    this.element.innerHTML = `<strong class="turbo-frame-error">Content missing</strong>`;
  }
  get snapshot() {
    return new Snapshot(this.element);
  }
};
var LinkInterceptor = class {
  constructor(delegate, element) {
    this.delegate = delegate;
    this.element = element;
  }
  start() {
    this.element.addEventListener("click", this.clickBubbled);
    document.addEventListener("turbo:click", this.linkClicked);
    document.addEventListener("turbo:before-visit", this.willVisit);
  }
  stop() {
    this.element.removeEventListener("click", this.clickBubbled);
    document.removeEventListener("turbo:click", this.linkClicked);
    document.removeEventListener("turbo:before-visit", this.willVisit);
  }
  clickBubbled = (event) => {
    if (this.clickEventIsSignificant(event)) {
      this.clickEvent = event;
    } else {
      delete this.clickEvent;
    }
  };
  linkClicked = (event) => {
    if (this.clickEvent && this.clickEventIsSignificant(event)) {
      if (this.delegate.shouldInterceptLinkClick(event.target, event.detail.url, event.detail.originalEvent)) {
        this.clickEvent.preventDefault();
        event.preventDefault();
        this.delegate.linkClickIntercepted(event.target, event.detail.url, event.detail.originalEvent);
      }
    }
    delete this.clickEvent;
  };
  willVisit = (_event) => {
    delete this.clickEvent;
  };
  clickEventIsSignificant(event) {
    const target = event.composed ? event.target?.parentElement : event.target;
    const element = findLinkFromClickTarget(target) || target;
    return element instanceof Element && element.closest("turbo-frame, html") == this.element;
  }
};
var LinkClickObserver = class {
  started = false;
  constructor(delegate, eventTarget) {
    this.delegate = delegate;
    this.eventTarget = eventTarget;
  }
  start() {
    if (!this.started) {
      this.eventTarget.addEventListener("click", this.clickCaptured, true);
      this.started = true;
    }
  }
  stop() {
    if (this.started) {
      this.eventTarget.removeEventListener("click", this.clickCaptured, true);
      this.started = false;
    }
  }
  clickCaptured = () => {
    this.eventTarget.removeEventListener("click", this.clickBubbled, false);
    this.eventTarget.addEventListener("click", this.clickBubbled, false);
  };
  clickBubbled = (event) => {
    if (event instanceof MouseEvent && this.clickEventIsSignificant(event)) {
      const target = event.composedPath && event.composedPath()[0] || event.target;
      const link = findLinkFromClickTarget(target);
      if (link && doesNotTargetIFrame(link.target)) {
        const location2 = getLocationForLink(link);
        if (this.delegate.willFollowLinkToLocation(link, location2, event)) {
          event.preventDefault();
          this.delegate.followedLinkToLocation(link, location2);
        }
      }
    }
  };
  clickEventIsSignificant(event) {
    return !(event.target && event.target.isContentEditable || event.defaultPrevented || event.which > 1 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey);
  }
};
var FormLinkClickObserver = class {
  constructor(delegate, element) {
    this.delegate = delegate;
    this.linkInterceptor = new LinkClickObserver(this, element);
  }
  start() {
    this.linkInterceptor.start();
  }
  stop() {
    this.linkInterceptor.stop();
  }
  // Link hover observer delegate
  canPrefetchRequestToLocation(link, location2) {
    return false;
  }
  prefetchAndCacheRequestToLocation(link, location2) {
    return;
  }
  // Link click observer delegate
  willFollowLinkToLocation(link, location2, originalEvent) {
    return this.delegate.willSubmitFormLinkToLocation(link, location2, originalEvent) && (link.hasAttribute("data-turbo-method") || link.hasAttribute("data-turbo-stream"));
  }
  followedLinkToLocation(link, location2) {
    const form = document.createElement("form");
    const type = "hidden";
    for (const [name, value] of location2.searchParams) {
      form.append(Object.assign(document.createElement("input"), { type, name, value }));
    }
    const action = Object.assign(location2, { search: "" });
    form.setAttribute("data-turbo", "true");
    form.setAttribute("action", action.href);
    form.setAttribute("hidden", "");
    const method = link.getAttribute("data-turbo-method");
    if (method) form.setAttribute("method", method);
    const turboFrame = link.getAttribute("data-turbo-frame");
    if (turboFrame) form.setAttribute("data-turbo-frame", turboFrame);
    const turboAction = getVisitAction(link);
    if (turboAction) form.setAttribute("data-turbo-action", turboAction);
    const turboConfirm = link.getAttribute("data-turbo-confirm");
    if (turboConfirm) form.setAttribute("data-turbo-confirm", turboConfirm);
    const turboStream = link.hasAttribute("data-turbo-stream");
    if (turboStream) form.setAttribute("data-turbo-stream", "");
    this.delegate.submittedFormLinkToLocation(link, location2, form);
    document.body.appendChild(form);
    form.addEventListener("turbo:submit-end", () => form.remove(), { once: true });
    requestAnimationFrame(() => form.requestSubmit());
  }
};
var Bardo = class {
  static async preservingPermanentElements(delegate, permanentElementMap, callback) {
    const bardo = new this(delegate, permanentElementMap);
    bardo.enter();
    await callback();
    bardo.leave();
  }
  constructor(delegate, permanentElementMap) {
    this.delegate = delegate;
    this.permanentElementMap = permanentElementMap;
  }
  enter() {
    for (const id in this.permanentElementMap) {
      const [currentPermanentElement, newPermanentElement] = this.permanentElementMap[id];
      this.delegate.enteringBardo(currentPermanentElement, newPermanentElement);
      this.replaceNewPermanentElementWithPlaceholder(newPermanentElement);
    }
  }
  leave() {
    for (const id in this.permanentElementMap) {
      const [currentPermanentElement] = this.permanentElementMap[id];
      this.replaceCurrentPermanentElementWithClone(currentPermanentElement);
      this.replacePlaceholderWithPermanentElement(currentPermanentElement);
      this.delegate.leavingBardo(currentPermanentElement);
    }
  }
  replaceNewPermanentElementWithPlaceholder(permanentElement) {
    const placeholder = createPlaceholderForPermanentElement(permanentElement);
    permanentElement.replaceWith(placeholder);
  }
  replaceCurrentPermanentElementWithClone(permanentElement) {
    const clone = permanentElement.cloneNode(true);
    permanentElement.replaceWith(clone);
  }
  replacePlaceholderWithPermanentElement(permanentElement) {
    const placeholder = this.getPlaceholderById(permanentElement.id);
    placeholder?.replaceWith(permanentElement);
  }
  getPlaceholderById(id) {
    return this.placeholders.find((element) => element.content == id);
  }
  get placeholders() {
    return [...document.querySelectorAll("meta[name=turbo-permanent-placeholder][content]")];
  }
};
function createPlaceholderForPermanentElement(permanentElement) {
  const element = document.createElement("meta");
  element.setAttribute("name", "turbo-permanent-placeholder");
  element.setAttribute("content", permanentElement.id);
  return element;
}
var Renderer = class {
  #activeElement = null;
  static renderElement(currentElement, newElement) {
  }
  constructor(currentSnapshot, newSnapshot, isPreview, willRender = true) {
    this.currentSnapshot = currentSnapshot;
    this.newSnapshot = newSnapshot;
    this.isPreview = isPreview;
    this.willRender = willRender;
    this.renderElement = this.constructor.renderElement;
    this.promise = new Promise((resolve, reject) => this.resolvingFunctions = { resolve, reject });
  }
  get shouldRender() {
    return true;
  }
  get shouldAutofocus() {
    return true;
  }
  get reloadReason() {
    return;
  }
  prepareToRender() {
    return;
  }
  render() {
  }
  finishRendering() {
    if (this.resolvingFunctions) {
      this.resolvingFunctions.resolve();
      delete this.resolvingFunctions;
    }
  }
  async preservingPermanentElements(callback) {
    await Bardo.preservingPermanentElements(this, this.permanentElementMap, callback);
  }
  focusFirstAutofocusableElement() {
    if (this.shouldAutofocus) {
      const element = this.connectedSnapshot.firstAutofocusableElement;
      if (element) {
        element.focus();
      }
    }
  }
  // Bardo delegate
  enteringBardo(currentPermanentElement) {
    if (this.#activeElement) return;
    if (currentPermanentElement.contains(this.currentSnapshot.activeElement)) {
      this.#activeElement = this.currentSnapshot.activeElement;
    }
  }
  leavingBardo(currentPermanentElement) {
    if (currentPermanentElement.contains(this.#activeElement) && this.#activeElement instanceof HTMLElement) {
      this.#activeElement.focus();
      this.#activeElement = null;
    }
  }
  get connectedSnapshot() {
    return this.newSnapshot.isConnected ? this.newSnapshot : this.currentSnapshot;
  }
  get currentElement() {
    return this.currentSnapshot.element;
  }
  get newElement() {
    return this.newSnapshot.element;
  }
  get permanentElementMap() {
    return this.currentSnapshot.getPermanentElementMapForSnapshot(this.newSnapshot);
  }
  get renderMethod() {
    return "replace";
  }
};
var FrameRenderer = class extends Renderer {
  static renderElement(currentElement, newElement) {
    const destinationRange = document.createRange();
    destinationRange.selectNodeContents(currentElement);
    destinationRange.deleteContents();
    const frameElement = newElement;
    const sourceRange = frameElement.ownerDocument?.createRange();
    if (sourceRange) {
      sourceRange.selectNodeContents(frameElement);
      currentElement.appendChild(sourceRange.extractContents());
    }
  }
  constructor(delegate, currentSnapshot, newSnapshot, renderElement, isPreview, willRender = true) {
    super(currentSnapshot, newSnapshot, renderElement, isPreview, willRender);
    this.delegate = delegate;
  }
  get shouldRender() {
    return true;
  }
  async render() {
    await nextRepaint();
    this.preservingPermanentElements(() => {
      this.loadFrameElement();
    });
    this.scrollFrameIntoView();
    await nextRepaint();
    this.focusFirstAutofocusableElement();
    await nextRepaint();
    this.activateScriptElements();
  }
  loadFrameElement() {
    this.delegate.willRenderFrame(this.currentElement, this.newElement);
    this.renderElement(this.currentElement, this.newElement);
  }
  scrollFrameIntoView() {
    if (this.currentElement.autoscroll || this.newElement.autoscroll) {
      const element = this.currentElement.firstElementChild;
      const block = readScrollLogicalPosition(this.currentElement.getAttribute("data-autoscroll-block"), "end");
      const behavior = readScrollBehavior(this.currentElement.getAttribute("data-autoscroll-behavior"), "auto");
      if (element) {
        element.scrollIntoView({ block, behavior });
        return true;
      }
    }
    return false;
  }
  activateScriptElements() {
    for (const inertScriptElement of this.newScriptElements) {
      const activatedScriptElement = activateScriptElement(inertScriptElement);
      inertScriptElement.replaceWith(activatedScriptElement);
    }
  }
  get newScriptElements() {
    return this.currentElement.querySelectorAll("script");
  }
};
function readScrollLogicalPosition(value, defaultValue) {
  if (value == "end" || value == "start" || value == "center" || value == "nearest") {
    return value;
  } else {
    return defaultValue;
  }
}
function readScrollBehavior(value, defaultValue) {
  if (value == "auto" || value == "smooth") {
    return value;
  } else {
    return defaultValue;
  }
}
var Idiomorph = (function() {
  const noOp = () => {
  };
  const defaults = {
    morphStyle: "outerHTML",
    callbacks: {
      beforeNodeAdded: noOp,
      afterNodeAdded: noOp,
      beforeNodeMorphed: noOp,
      afterNodeMorphed: noOp,
      beforeNodeRemoved: noOp,
      afterNodeRemoved: noOp,
      beforeAttributeUpdated: noOp
    },
    head: {
      style: "merge",
      shouldPreserve: (elt) => elt.getAttribute("im-preserve") === "true",
      shouldReAppend: (elt) => elt.getAttribute("im-re-append") === "true",
      shouldRemove: noOp,
      afterHeadMorphed: noOp
    },
    restoreFocus: true
  };
  function morph(oldNode, newContent, config2 = {}) {
    oldNode = normalizeElement(oldNode);
    const newNode = normalizeParent(newContent);
    const ctx = createMorphContext(oldNode, newNode, config2);
    const morphedNodes = saveAndRestoreFocus(ctx, () => {
      return withHeadBlocking(
        ctx,
        oldNode,
        newNode,
        /** @param {MorphContext} ctx */
        (ctx2) => {
          if (ctx2.morphStyle === "innerHTML") {
            morphChildren2(ctx2, oldNode, newNode);
            return Array.from(oldNode.childNodes);
          } else {
            return morphOuterHTML(ctx2, oldNode, newNode);
          }
        }
      );
    });
    ctx.pantry.remove();
    return morphedNodes;
  }
  function morphOuterHTML(ctx, oldNode, newNode) {
    const oldParent = normalizeParent(oldNode);
    morphChildren2(
      ctx,
      oldParent,
      newNode,
      // these two optional params are the secret sauce
      oldNode,
      // start point for iteration
      oldNode.nextSibling
      // end point for iteration
    );
    return Array.from(oldParent.childNodes);
  }
  function saveAndRestoreFocus(ctx, fn) {
    if (!ctx.config.restoreFocus) return fn();
    let activeElement = (
      /** @type {HTMLInputElement|HTMLTextAreaElement|null} */
      document.activeElement
    );
    if (!(activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement)) {
      return fn();
    }
    const { id: activeElementId, selectionStart, selectionEnd } = activeElement;
    const results = fn();
    if (activeElementId && activeElementId !== document.activeElement?.getAttribute("id")) {
      activeElement = ctx.target.querySelector(`[id="${activeElementId}"]`);
      activeElement?.focus();
    }
    if (activeElement && !activeElement.selectionEnd && selectionEnd) {
      activeElement.setSelectionRange(selectionStart, selectionEnd);
    }
    return results;
  }
  const morphChildren2 = /* @__PURE__ */ (function() {
    function morphChildren3(ctx, oldParent, newParent, insertionPoint = null, endPoint = null) {
      if (oldParent instanceof HTMLTemplateElement && newParent instanceof HTMLTemplateElement) {
        oldParent = oldParent.content;
        newParent = newParent.content;
      }
      insertionPoint ||= oldParent.firstChild;
      for (const newChild of newParent.childNodes) {
        if (insertionPoint && insertionPoint != endPoint) {
          const bestMatch = findBestMatch(
            ctx,
            newChild,
            insertionPoint,
            endPoint
          );
          if (bestMatch) {
            if (bestMatch !== insertionPoint) {
              removeNodesBetween(ctx, insertionPoint, bestMatch);
            }
            morphNode(bestMatch, newChild, ctx);
            insertionPoint = bestMatch.nextSibling;
            continue;
          }
        }
        if (newChild instanceof Element) {
          const newChildId = (
            /** @type {String} */
            newChild.getAttribute("id")
          );
          if (ctx.persistentIds.has(newChildId)) {
            const movedChild = moveBeforeById(
              oldParent,
              newChildId,
              insertionPoint,
              ctx
            );
            morphNode(movedChild, newChild, ctx);
            insertionPoint = movedChild.nextSibling;
            continue;
          }
        }
        const insertedNode = createNode(
          oldParent,
          newChild,
          insertionPoint,
          ctx
        );
        if (insertedNode) {
          insertionPoint = insertedNode.nextSibling;
        }
      }
      while (insertionPoint && insertionPoint != endPoint) {
        const tempNode = insertionPoint;
        insertionPoint = insertionPoint.nextSibling;
        removeNode(ctx, tempNode);
      }
    }
    function createNode(oldParent, newChild, insertionPoint, ctx) {
      if (ctx.callbacks.beforeNodeAdded(newChild) === false) return null;
      if (ctx.idMap.has(newChild)) {
        const newEmptyChild = document.createElement(
          /** @type {Element} */
          newChild.tagName
        );
        oldParent.insertBefore(newEmptyChild, insertionPoint);
        morphNode(newEmptyChild, newChild, ctx);
        ctx.callbacks.afterNodeAdded(newEmptyChild);
        return newEmptyChild;
      } else {
        const newClonedChild = document.importNode(newChild, true);
        oldParent.insertBefore(newClonedChild, insertionPoint);
        ctx.callbacks.afterNodeAdded(newClonedChild);
        return newClonedChild;
      }
    }
    const findBestMatch = /* @__PURE__ */ (function() {
      function findBestMatch2(ctx, node, startPoint, endPoint) {
        let softMatch = null;
        let nextSibling = node.nextSibling;
        let siblingSoftMatchCount = 0;
        let cursor = startPoint;
        while (cursor && cursor != endPoint) {
          if (isSoftMatch(cursor, node)) {
            if (isIdSetMatch(ctx, cursor, node)) {
              return cursor;
            }
            if (softMatch === null) {
              if (!ctx.idMap.has(cursor)) {
                softMatch = cursor;
              }
            }
          }
          if (softMatch === null && nextSibling && isSoftMatch(cursor, nextSibling)) {
            siblingSoftMatchCount++;
            nextSibling = nextSibling.nextSibling;
            if (siblingSoftMatchCount >= 2) {
              softMatch = void 0;
            }
          }
          if (ctx.activeElementAndParents.includes(cursor)) break;
          cursor = cursor.nextSibling;
        }
        return softMatch || null;
      }
      function isIdSetMatch(ctx, oldNode, newNode) {
        let oldSet = ctx.idMap.get(oldNode);
        let newSet = ctx.idMap.get(newNode);
        if (!newSet || !oldSet) return false;
        for (const id of oldSet) {
          if (newSet.has(id)) {
            return true;
          }
        }
        return false;
      }
      function isSoftMatch(oldNode, newNode) {
        const oldElt = (
          /** @type {Element} */
          oldNode
        );
        const newElt = (
          /** @type {Element} */
          newNode
        );
        return oldElt.nodeType === newElt.nodeType && oldElt.tagName === newElt.tagName && // If oldElt has an `id` with possible state and it doesn't match newElt.id then avoid morphing.
        // We'll still match an anonymous node with an IDed newElt, though, because if it got this far,
        // its not persistent, and new nodes can't have any hidden state.
        // We can't use .id because of form input shadowing, and we can't count on .getAttribute's presence because it could be a document-fragment
        (!oldElt.getAttribute?.("id") || oldElt.getAttribute?.("id") === newElt.getAttribute?.("id"));
      }
      return findBestMatch2;
    })();
    function removeNode(ctx, node) {
      if (ctx.idMap.has(node)) {
        moveBefore(ctx.pantry, node, null);
      } else {
        if (ctx.callbacks.beforeNodeRemoved(node) === false) return;
        node.parentNode?.removeChild(node);
        ctx.callbacks.afterNodeRemoved(node);
      }
    }
    function removeNodesBetween(ctx, startInclusive, endExclusive) {
      let cursor = startInclusive;
      while (cursor && cursor !== endExclusive) {
        let tempNode = (
          /** @type {Node} */
          cursor
        );
        cursor = cursor.nextSibling;
        removeNode(ctx, tempNode);
      }
      return cursor;
    }
    function moveBeforeById(parentNode, id, after, ctx) {
      const target = (
        /** @type {Element} - will always be found */
        // ctx.target.id unsafe because of form input shadowing
        // ctx.target could be a document fragment which doesn't have `getAttribute`
        ctx.target.getAttribute?.("id") === id && ctx.target || ctx.target.querySelector(`[id="${id}"]`) || ctx.pantry.querySelector(`[id="${id}"]`)
      );
      removeElementFromAncestorsIdMaps(target, ctx);
      moveBefore(parentNode, target, after);
      return target;
    }
    function removeElementFromAncestorsIdMaps(element, ctx) {
      const id = (
        /** @type {String} */
        element.getAttribute("id")
      );
      while (element = element.parentNode) {
        let idSet = ctx.idMap.get(element);
        if (idSet) {
          idSet.delete(id);
          if (!idSet.size) {
            ctx.idMap.delete(element);
          }
        }
      }
    }
    function moveBefore(parentNode, element, after) {
      if (parentNode.moveBefore) {
        try {
          parentNode.moveBefore(element, after);
        } catch (e) {
          parentNode.insertBefore(element, after);
        }
      } else {
        parentNode.insertBefore(element, after);
      }
    }
    return morphChildren3;
  })();
  const morphNode = /* @__PURE__ */ (function() {
    function morphNode2(oldNode, newContent, ctx) {
      if (ctx.ignoreActive && oldNode === document.activeElement) {
        return null;
      }
      if (ctx.callbacks.beforeNodeMorphed(oldNode, newContent) === false) {
        return oldNode;
      }
      if (oldNode instanceof HTMLHeadElement && ctx.head.ignore) ;
      else if (oldNode instanceof HTMLHeadElement && ctx.head.style !== "morph") {
        handleHeadElement(
          oldNode,
          /** @type {HTMLHeadElement} */
          newContent,
          ctx
        );
      } else {
        morphAttributes(oldNode, newContent, ctx);
        if (!ignoreValueOfActiveElement(oldNode, ctx)) {
          morphChildren2(ctx, oldNode, newContent);
        }
      }
      ctx.callbacks.afterNodeMorphed(oldNode, newContent);
      return oldNode;
    }
    function morphAttributes(oldNode, newNode, ctx) {
      let type = newNode.nodeType;
      if (type === 1) {
        const oldElt = (
          /** @type {Element} */
          oldNode
        );
        const newElt = (
          /** @type {Element} */
          newNode
        );
        const oldAttributes = oldElt.attributes;
        const newAttributes = newElt.attributes;
        for (const newAttribute of newAttributes) {
          if (ignoreAttribute(newAttribute.name, oldElt, "update", ctx)) {
            continue;
          }
          if (oldElt.getAttribute(newAttribute.name) !== newAttribute.value) {
            oldElt.setAttribute(newAttribute.name, newAttribute.value);
          }
        }
        for (let i = oldAttributes.length - 1; 0 <= i; i--) {
          const oldAttribute = oldAttributes[i];
          if (!oldAttribute) continue;
          if (!newElt.hasAttribute(oldAttribute.name)) {
            if (ignoreAttribute(oldAttribute.name, oldElt, "remove", ctx)) {
              continue;
            }
            oldElt.removeAttribute(oldAttribute.name);
          }
        }
        if (!ignoreValueOfActiveElement(oldElt, ctx)) {
          syncInputValue(oldElt, newElt, ctx);
        }
      }
      if (type === 8 || type === 3) {
        if (oldNode.nodeValue !== newNode.nodeValue) {
          oldNode.nodeValue = newNode.nodeValue;
        }
      }
    }
    function syncInputValue(oldElement, newElement, ctx) {
      if (oldElement instanceof HTMLInputElement && newElement instanceof HTMLInputElement && newElement.type !== "file") {
        let newValue = newElement.value;
        let oldValue = oldElement.value;
        syncBooleanAttribute(oldElement, newElement, "checked", ctx);
        syncBooleanAttribute(oldElement, newElement, "disabled", ctx);
        if (!newElement.hasAttribute("value")) {
          if (!ignoreAttribute("value", oldElement, "remove", ctx)) {
            oldElement.value = "";
            oldElement.removeAttribute("value");
          }
        } else if (oldValue !== newValue) {
          if (!ignoreAttribute("value", oldElement, "update", ctx)) {
            oldElement.setAttribute("value", newValue);
            oldElement.value = newValue;
          }
        }
      } else if (oldElement instanceof HTMLOptionElement && newElement instanceof HTMLOptionElement) {
        syncBooleanAttribute(oldElement, newElement, "selected", ctx);
      } else if (oldElement instanceof HTMLTextAreaElement && newElement instanceof HTMLTextAreaElement) {
        let newValue = newElement.value;
        let oldValue = oldElement.value;
        if (ignoreAttribute("value", oldElement, "update", ctx)) {
          return;
        }
        if (newValue !== oldValue) {
          oldElement.value = newValue;
        }
        if (oldElement.firstChild && oldElement.firstChild.nodeValue !== newValue) {
          oldElement.firstChild.nodeValue = newValue;
        }
      }
    }
    function syncBooleanAttribute(oldElement, newElement, attributeName, ctx) {
      const newLiveValue = newElement[attributeName], oldLiveValue = oldElement[attributeName];
      if (newLiveValue !== oldLiveValue) {
        const ignoreUpdate = ignoreAttribute(
          attributeName,
          oldElement,
          "update",
          ctx
        );
        if (!ignoreUpdate) {
          oldElement[attributeName] = newElement[attributeName];
        }
        if (newLiveValue) {
          if (!ignoreUpdate) {
            oldElement.setAttribute(attributeName, "");
          }
        } else {
          if (!ignoreAttribute(attributeName, oldElement, "remove", ctx)) {
            oldElement.removeAttribute(attributeName);
          }
        }
      }
    }
    function ignoreAttribute(attr, element, updateType, ctx) {
      if (attr === "value" && ctx.ignoreActiveValue && element === document.activeElement) {
        return true;
      }
      return ctx.callbacks.beforeAttributeUpdated(attr, element, updateType) === false;
    }
    function ignoreValueOfActiveElement(possibleActiveElement, ctx) {
      return !!ctx.ignoreActiveValue && possibleActiveElement === document.activeElement && possibleActiveElement !== document.body;
    }
    return morphNode2;
  })();
  function withHeadBlocking(ctx, oldNode, newNode, callback) {
    if (ctx.head.block) {
      const oldHead = oldNode.querySelector("head");
      const newHead = newNode.querySelector("head");
      if (oldHead && newHead) {
        const promises = handleHeadElement(oldHead, newHead, ctx);
        return Promise.all(promises).then(() => {
          const newCtx = Object.assign(ctx, {
            head: {
              block: false,
              ignore: true
            }
          });
          return callback(newCtx);
        });
      }
    }
    return callback(ctx);
  }
  function handleHeadElement(oldHead, newHead, ctx) {
    let added = [];
    let removed = [];
    let preserved = [];
    let nodesToAppend = [];
    let srcToNewHeadNodes = /* @__PURE__ */ new Map();
    for (const newHeadChild of newHead.children) {
      srcToNewHeadNodes.set(newHeadChild.outerHTML, newHeadChild);
    }
    for (const currentHeadElt of oldHead.children) {
      let inNewContent = srcToNewHeadNodes.has(currentHeadElt.outerHTML);
      let isReAppended = ctx.head.shouldReAppend(currentHeadElt);
      let isPreserved = ctx.head.shouldPreserve(currentHeadElt);
      if (inNewContent || isPreserved) {
        if (isReAppended) {
          removed.push(currentHeadElt);
        } else {
          srcToNewHeadNodes.delete(currentHeadElt.outerHTML);
          preserved.push(currentHeadElt);
        }
      } else {
        if (ctx.head.style === "append") {
          if (isReAppended) {
            removed.push(currentHeadElt);
            nodesToAppend.push(currentHeadElt);
          }
        } else {
          if (ctx.head.shouldRemove(currentHeadElt) !== false) {
            removed.push(currentHeadElt);
          }
        }
      }
    }
    nodesToAppend.push(...srcToNewHeadNodes.values());
    let promises = [];
    for (const newNode of nodesToAppend) {
      let newElt = (
        /** @type {ChildNode} */
        document.createRange().createContextualFragment(newNode.outerHTML).firstChild
      );
      if (ctx.callbacks.beforeNodeAdded(newElt) !== false) {
        if ("href" in newElt && newElt.href || "src" in newElt && newElt.src) {
          let resolve;
          let promise = new Promise(function(_resolve) {
            resolve = _resolve;
          });
          newElt.addEventListener("load", function() {
            resolve();
          });
          promises.push(promise);
        }
        oldHead.appendChild(newElt);
        ctx.callbacks.afterNodeAdded(newElt);
        added.push(newElt);
      }
    }
    for (const removedElement of removed) {
      if (ctx.callbacks.beforeNodeRemoved(removedElement) !== false) {
        oldHead.removeChild(removedElement);
        ctx.callbacks.afterNodeRemoved(removedElement);
      }
    }
    ctx.head.afterHeadMorphed(oldHead, {
      added,
      kept: preserved,
      removed
    });
    return promises;
  }
  const createMorphContext = /* @__PURE__ */ (function() {
    function createMorphContext2(oldNode, newContent, config2) {
      const { persistentIds, idMap } = createIdMaps(oldNode, newContent);
      const mergedConfig = mergeDefaults(config2);
      const morphStyle = mergedConfig.morphStyle || "outerHTML";
      if (!["innerHTML", "outerHTML"].includes(morphStyle)) {
        throw `Do not understand how to morph style ${morphStyle}`;
      }
      return {
        target: oldNode,
        newContent,
        config: mergedConfig,
        morphStyle,
        ignoreActive: mergedConfig.ignoreActive,
        ignoreActiveValue: mergedConfig.ignoreActiveValue,
        restoreFocus: mergedConfig.restoreFocus,
        idMap,
        persistentIds,
        pantry: createPantry(),
        activeElementAndParents: createActiveElementAndParents(oldNode),
        callbacks: mergedConfig.callbacks,
        head: mergedConfig.head
      };
    }
    function mergeDefaults(config2) {
      let finalConfig = Object.assign({}, defaults);
      Object.assign(finalConfig, config2);
      finalConfig.callbacks = Object.assign(
        {},
        defaults.callbacks,
        config2.callbacks
      );
      finalConfig.head = Object.assign({}, defaults.head, config2.head);
      return finalConfig;
    }
    function createPantry() {
      const pantry = document.createElement("div");
      pantry.hidden = true;
      document.body.insertAdjacentElement("afterend", pantry);
      return pantry;
    }
    function createActiveElementAndParents(oldNode) {
      let activeElementAndParents = [];
      let elt = document.activeElement;
      if (elt?.tagName !== "BODY" && oldNode.contains(elt)) {
        while (elt) {
          activeElementAndParents.push(elt);
          if (elt === oldNode) break;
          elt = elt.parentElement;
        }
      }
      return activeElementAndParents;
    }
    function findIdElements(root) {
      let elements = Array.from(root.querySelectorAll("[id]"));
      if (root.getAttribute?.("id")) {
        elements.push(root);
      }
      return elements;
    }
    function populateIdMapWithTree(idMap, persistentIds, root, elements) {
      for (const elt of elements) {
        const id = (
          /** @type {String} */
          elt.getAttribute("id")
        );
        if (persistentIds.has(id)) {
          let current = elt;
          while (current) {
            let idSet = idMap.get(current);
            if (idSet == null) {
              idSet = /* @__PURE__ */ new Set();
              idMap.set(current, idSet);
            }
            idSet.add(id);
            if (current === root) break;
            current = current.parentElement;
          }
        }
      }
    }
    function createIdMaps(oldContent, newContent) {
      const oldIdElements = findIdElements(oldContent);
      const newIdElements = findIdElements(newContent);
      const persistentIds = createPersistentIds(oldIdElements, newIdElements);
      let idMap = /* @__PURE__ */ new Map();
      populateIdMapWithTree(idMap, persistentIds, oldContent, oldIdElements);
      const newRoot = newContent.__idiomorphRoot || newContent;
      populateIdMapWithTree(idMap, persistentIds, newRoot, newIdElements);
      return { persistentIds, idMap };
    }
    function createPersistentIds(oldIdElements, newIdElements) {
      let duplicateIds = /* @__PURE__ */ new Set();
      let oldIdTagNameMap = /* @__PURE__ */ new Map();
      for (const { id, tagName } of oldIdElements) {
        if (oldIdTagNameMap.has(id)) {
          duplicateIds.add(id);
        } else {
          oldIdTagNameMap.set(id, tagName);
        }
      }
      let persistentIds = /* @__PURE__ */ new Set();
      for (const { id, tagName } of newIdElements) {
        if (persistentIds.has(id)) {
          duplicateIds.add(id);
        } else if (oldIdTagNameMap.get(id) === tagName) {
          persistentIds.add(id);
        }
      }
      for (const id of duplicateIds) {
        persistentIds.delete(id);
      }
      return persistentIds;
    }
    return createMorphContext2;
  })();
  const { normalizeElement, normalizeParent } = /* @__PURE__ */ (function() {
    const generatedByIdiomorph = /* @__PURE__ */ new WeakSet();
    function normalizeElement2(content) {
      if (content instanceof Document) {
        return content.documentElement;
      } else {
        return content;
      }
    }
    function normalizeParent2(newContent) {
      if (newContent == null) {
        return document.createElement("div");
      } else if (typeof newContent === "string") {
        return normalizeParent2(parseContent(newContent));
      } else if (generatedByIdiomorph.has(
        /** @type {Element} */
        newContent
      )) {
        return (
          /** @type {Element} */
          newContent
        );
      } else if (newContent instanceof Node) {
        if (newContent.parentNode) {
          return (
            /** @type {any} */
            new SlicedParentNode(newContent)
          );
        } else {
          const dummyParent = document.createElement("div");
          dummyParent.append(newContent);
          return dummyParent;
        }
      } else {
        const dummyParent = document.createElement("div");
        for (const elt of [...newContent]) {
          dummyParent.append(elt);
        }
        return dummyParent;
      }
    }
    class SlicedParentNode {
      /** @param {Node} node */
      constructor(node) {
        this.originalNode = node;
        this.realParentNode = /** @type {Element} */
        node.parentNode;
        this.previousSibling = node.previousSibling;
        this.nextSibling = node.nextSibling;
      }
      /** @returns {Node[]} */
      get childNodes() {
        const nodes = [];
        let cursor = this.previousSibling ? this.previousSibling.nextSibling : this.realParentNode.firstChild;
        while (cursor && cursor != this.nextSibling) {
          nodes.push(cursor);
          cursor = cursor.nextSibling;
        }
        return nodes;
      }
      /**
       * @param {string} selector
       * @returns {Element[]}
       */
      querySelectorAll(selector) {
        return this.childNodes.reduce(
          (results, node) => {
            if (node instanceof Element) {
              if (node.matches(selector)) results.push(node);
              const nodeList = node.querySelectorAll(selector);
              for (let i = 0; i < nodeList.length; i++) {
                results.push(nodeList[i]);
              }
            }
            return results;
          },
          /** @type {Element[]} */
          []
        );
      }
      /**
       * @param {Node} node
       * @param {Node} referenceNode
       * @returns {Node}
       */
      insertBefore(node, referenceNode) {
        return this.realParentNode.insertBefore(node, referenceNode);
      }
      /**
       * @param {Node} node
       * @param {Node} referenceNode
       * @returns {Node}
       */
      moveBefore(node, referenceNode) {
        return this.realParentNode.moveBefore(node, referenceNode);
      }
      /**
       * for later use with populateIdMapWithTree to halt upwards iteration
       * @returns {Node}
       */
      get __idiomorphRoot() {
        return this.originalNode;
      }
    }
    function parseContent(newContent) {
      let parser = new DOMParser();
      let contentWithSvgsRemoved = newContent.replace(
        /<svg(\s[^>]*>|>)([\s\S]*?)<\/svg>/gim,
        ""
      );
      if (contentWithSvgsRemoved.match(/<\/html>/) || contentWithSvgsRemoved.match(/<\/head>/) || contentWithSvgsRemoved.match(/<\/body>/)) {
        let content = parser.parseFromString(newContent, "text/html");
        if (contentWithSvgsRemoved.match(/<\/html>/)) {
          generatedByIdiomorph.add(content);
          return content;
        } else {
          let htmlElement = content.firstChild;
          if (htmlElement) {
            generatedByIdiomorph.add(htmlElement);
          }
          return htmlElement;
        }
      } else {
        let responseDoc = parser.parseFromString(
          "<body><template>" + newContent + "</template></body>",
          "text/html"
        );
        let content = (
          /** @type {HTMLTemplateElement} */
          responseDoc.body.querySelector("template").content
        );
        generatedByIdiomorph.add(content);
        return content;
      }
    }
    return { normalizeElement: normalizeElement2, normalizeParent: normalizeParent2 };
  })();
  return {
    morph,
    defaults
  };
})();
function morphElements(currentElement, newElement, { callbacks, ...options } = {}) {
  Idiomorph.morph(currentElement, newElement, {
    ...options,
    callbacks: new DefaultIdiomorphCallbacks(callbacks)
  });
}
function morphChildren(currentElement, newElement, options = {}) {
  morphElements(currentElement, newElement.childNodes, {
    ...options,
    morphStyle: "innerHTML"
  });
}
function shouldRefreshFrameWithMorphing(currentFrame, newFrame) {
  return currentFrame instanceof FrameElement && currentFrame.shouldReloadWithMorph && (!newFrame || areFramesCompatibleForRefreshing(currentFrame, newFrame)) && !currentFrame.closest("[data-turbo-permanent]");
}
function areFramesCompatibleForRefreshing(currentFrame, newFrame) {
  return newFrame instanceof Element && newFrame.nodeName === "TURBO-FRAME" && currentFrame.id === newFrame.id && (!newFrame.getAttribute("src") || urlsAreEqual(currentFrame.src, newFrame.getAttribute("src")));
}
function closestFrameReloadableWithMorphing(node) {
  return node.parentElement.closest("turbo-frame[src][refresh=morph]");
}
var DefaultIdiomorphCallbacks = class {
  #beforeNodeMorphed;
  constructor({ beforeNodeMorphed } = {}) {
    this.#beforeNodeMorphed = beforeNodeMorphed || (() => true);
  }
  beforeNodeAdded = (node) => {
    return !(node.id && node.hasAttribute("data-turbo-permanent") && document.getElementById(node.id));
  };
  beforeNodeMorphed = (currentElement, newElement) => {
    if (currentElement instanceof Element) {
      if (!currentElement.hasAttribute("data-turbo-permanent") && this.#beforeNodeMorphed(currentElement, newElement)) {
        const event = dispatch("turbo:before-morph-element", {
          cancelable: true,
          target: currentElement,
          detail: { currentElement, newElement }
        });
        return !event.defaultPrevented;
      } else {
        return false;
      }
    }
  };
  beforeAttributeUpdated = (attributeName, target, mutationType) => {
    const event = dispatch("turbo:before-morph-attribute", {
      cancelable: true,
      target,
      detail: { attributeName, mutationType }
    });
    return !event.defaultPrevented;
  };
  beforeNodeRemoved = (node) => {
    return this.beforeNodeMorphed(node);
  };
  afterNodeMorphed = (currentElement, newElement) => {
    if (currentElement instanceof Element) {
      dispatch("turbo:morph-element", {
        target: currentElement,
        detail: { currentElement, newElement }
      });
    }
  };
};
var MorphingFrameRenderer = class extends FrameRenderer {
  static renderElement(currentElement, newElement) {
    dispatch("turbo:before-frame-morph", {
      target: currentElement,
      detail: { currentElement, newElement }
    });
    morphChildren(currentElement, newElement, {
      callbacks: {
        beforeNodeMorphed: (node, newNode) => {
          if (shouldRefreshFrameWithMorphing(node, newNode) && closestFrameReloadableWithMorphing(node) === currentElement) {
            node.reload();
            return false;
          }
          return true;
        }
      }
    });
  }
  async preservingPermanentElements(callback) {
    return await callback();
  }
};
var ProgressBar = class _ProgressBar {
  static animationDuration = 300;
  /*ms*/
  static get defaultCSS() {
    return unindent`
      .turbo-progress-bar {
        position: fixed;
        display: block;
        top: 0;
        left: 0;
        height: 3px;
        background: #0076ff;
        z-index: 2147483647;
        transition:
          width ${_ProgressBar.animationDuration}ms ease-out,
          opacity ${_ProgressBar.animationDuration / 2}ms ${_ProgressBar.animationDuration / 2}ms ease-in;
        transform: translate3d(0, 0, 0);
      }
    `;
  }
  hiding = false;
  value = 0;
  visible = false;
  constructor() {
    this.stylesheetElement = this.createStylesheetElement();
    this.progressElement = this.createProgressElement();
    this.installStylesheetElement();
    this.setValue(0);
  }
  show() {
    if (!this.visible) {
      this.visible = true;
      this.installProgressElement();
      this.startTrickling();
    }
  }
  hide() {
    if (this.visible && !this.hiding) {
      this.hiding = true;
      this.fadeProgressElement(() => {
        this.uninstallProgressElement();
        this.stopTrickling();
        this.visible = false;
        this.hiding = false;
      });
    }
  }
  setValue(value) {
    this.value = value;
    this.refresh();
  }
  // Private
  installStylesheetElement() {
    document.head.insertBefore(this.stylesheetElement, document.head.firstChild);
  }
  installProgressElement() {
    this.progressElement.style.width = "0";
    this.progressElement.style.opacity = "1";
    document.documentElement.insertBefore(this.progressElement, document.body);
    this.refresh();
  }
  fadeProgressElement(callback) {
    this.progressElement.style.opacity = "0";
    setTimeout(callback, _ProgressBar.animationDuration * 1.5);
  }
  uninstallProgressElement() {
    if (this.progressElement.parentNode) {
      document.documentElement.removeChild(this.progressElement);
    }
  }
  startTrickling() {
    if (!this.trickleInterval) {
      this.trickleInterval = window.setInterval(this.trickle, _ProgressBar.animationDuration);
    }
  }
  stopTrickling() {
    window.clearInterval(this.trickleInterval);
    delete this.trickleInterval;
  }
  trickle = () => {
    this.setValue(this.value + Math.random() / 100);
  };
  refresh() {
    requestAnimationFrame(() => {
      this.progressElement.style.width = `${10 + this.value * 90}%`;
    });
  }
  createStylesheetElement() {
    const element = document.createElement("style");
    element.type = "text/css";
    element.textContent = _ProgressBar.defaultCSS;
    const cspNonce = getCspNonce();
    if (cspNonce) {
      element.nonce = cspNonce;
    }
    return element;
  }
  createProgressElement() {
    const element = document.createElement("div");
    element.className = "turbo-progress-bar";
    return element;
  }
};
var HeadSnapshot = class extends Snapshot {
  detailsByOuterHTML = this.children.filter((element) => !elementIsNoscript(element)).map((element) => elementWithoutNonce(element)).reduce((result, element) => {
    const { outerHTML } = element;
    const details = outerHTML in result ? result[outerHTML] : {
      type: elementType(element),
      tracked: elementIsTracked(element),
      elements: []
    };
    return {
      ...result,
      [outerHTML]: {
        ...details,
        elements: [...details.elements, element]
      }
    };
  }, {});
  get trackedElementSignature() {
    return Object.keys(this.detailsByOuterHTML).filter((outerHTML) => this.detailsByOuterHTML[outerHTML].tracked).join("");
  }
  getScriptElementsNotInSnapshot(snapshot) {
    return this.getElementsMatchingTypeNotInSnapshot("script", snapshot);
  }
  getStylesheetElementsNotInSnapshot(snapshot) {
    return this.getElementsMatchingTypeNotInSnapshot("stylesheet", snapshot);
  }
  getElementsMatchingTypeNotInSnapshot(matchedType, snapshot) {
    return Object.keys(this.detailsByOuterHTML).filter((outerHTML) => !(outerHTML in snapshot.detailsByOuterHTML)).map((outerHTML) => this.detailsByOuterHTML[outerHTML]).filter(({ type }) => type == matchedType).map(({ elements: [element] }) => element);
  }
  get provisionalElements() {
    return Object.keys(this.detailsByOuterHTML).reduce((result, outerHTML) => {
      const { type, tracked, elements } = this.detailsByOuterHTML[outerHTML];
      if (type == null && !tracked) {
        return [...result, ...elements];
      } else if (elements.length > 1) {
        return [...result, ...elements.slice(1)];
      } else {
        return result;
      }
    }, []);
  }
  getMetaValue(name) {
    const element = this.findMetaElementByName(name);
    return element ? element.getAttribute("content") : null;
  }
  findMetaElementByName(name) {
    return Object.keys(this.detailsByOuterHTML).reduce((result, outerHTML) => {
      const {
        elements: [element]
      } = this.detailsByOuterHTML[outerHTML];
      return elementIsMetaElementWithName(element, name) ? element : result;
    }, void 0 | void 0);
  }
};
function elementType(element) {
  if (elementIsScript(element)) {
    return "script";
  } else if (elementIsStylesheet(element)) {
    return "stylesheet";
  }
}
function elementIsTracked(element) {
  return element.getAttribute("data-turbo-track") == "reload";
}
function elementIsScript(element) {
  const tagName = element.localName;
  return tagName == "script";
}
function elementIsNoscript(element) {
  const tagName = element.localName;
  return tagName == "noscript";
}
function elementIsStylesheet(element) {
  const tagName = element.localName;
  return tagName == "style" || tagName == "link" && element.getAttribute("rel") == "stylesheet";
}
function elementIsMetaElementWithName(element, name) {
  const tagName = element.localName;
  return tagName == "meta" && element.getAttribute("name") == name;
}
function elementWithoutNonce(element) {
  if (element.hasAttribute("nonce")) {
    element.setAttribute("nonce", "");
  }
  return element;
}
var PageSnapshot = class _PageSnapshot extends Snapshot {
  static fromHTMLString(html = "") {
    return this.fromDocument(parseHTMLDocument(html));
  }
  static fromElement(element) {
    return this.fromDocument(element.ownerDocument);
  }
  static fromDocument({ documentElement, body, head }) {
    return new this(documentElement, body, new HeadSnapshot(head));
  }
  constructor(documentElement, body, headSnapshot) {
    super(body);
    this.documentElement = documentElement;
    this.headSnapshot = headSnapshot;
  }
  clone() {
    const clonedElement = this.element.cloneNode(true);
    const selectElements = this.element.querySelectorAll("select");
    const clonedSelectElements = clonedElement.querySelectorAll("select");
    for (const [index, source] of selectElements.entries()) {
      const clone = clonedSelectElements[index];
      for (const option of clone.selectedOptions) option.selected = false;
      for (const option of source.selectedOptions) clone.options[option.index].selected = true;
    }
    for (const clonedPasswordInput of clonedElement.querySelectorAll('input[type="password"]')) {
      clonedPasswordInput.value = "";
    }
    return new _PageSnapshot(this.documentElement, clonedElement, this.headSnapshot);
  }
  get lang() {
    return this.documentElement.getAttribute("lang");
  }
  get headElement() {
    return this.headSnapshot.element;
  }
  get rootLocation() {
    const root = this.getSetting("root") ?? "/";
    return expandURL(root);
  }
  get cacheControlValue() {
    return this.getSetting("cache-control");
  }
  get isPreviewable() {
    return this.cacheControlValue != "no-preview";
  }
  get isCacheable() {
    return this.cacheControlValue != "no-cache";
  }
  get isVisitable() {
    return this.getSetting("visit-control") != "reload";
  }
  get prefersViewTransitions() {
    const viewTransitionEnabled = this.getSetting("view-transition") === "true" || this.headSnapshot.getMetaValue("view-transition") === "same-origin";
    return viewTransitionEnabled && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  get shouldMorphPage() {
    return this.getSetting("refresh-method") === "morph";
  }
  get shouldPreserveScrollPosition() {
    return this.getSetting("refresh-scroll") === "preserve";
  }
  // Private
  getSetting(name) {
    return this.headSnapshot.getMetaValue(`turbo-${name}`);
  }
};
var ViewTransitioner = class {
  #viewTransitionStarted = false;
  #lastOperation = Promise.resolve();
  renderChange(useViewTransition, render) {
    if (useViewTransition && this.viewTransitionsAvailable && !this.#viewTransitionStarted) {
      this.#viewTransitionStarted = true;
      this.#lastOperation = this.#lastOperation.then(async () => {
        await document.startViewTransition(render).finished;
      });
    } else {
      this.#lastOperation = this.#lastOperation.then(render);
    }
    return this.#lastOperation;
  }
  get viewTransitionsAvailable() {
    return document.startViewTransition;
  }
};
var defaultOptions = {
  action: "advance",
  historyChanged: false,
  visitCachedSnapshot: () => {
  },
  willRender: true,
  updateHistory: true,
  shouldCacheSnapshot: true,
  acceptsStreamResponse: false
};
var TimingMetric = {
  visitStart: "visitStart",
  requestStart: "requestStart",
  requestEnd: "requestEnd",
  visitEnd: "visitEnd"
};
var VisitState = {
  initialized: "initialized",
  started: "started",
  canceled: "canceled",
  failed: "failed",
  completed: "completed"
};
var SystemStatusCode = {
  networkFailure: 0,
  timeoutFailure: -1,
  contentTypeMismatch: -2
};
var Direction = {
  advance: "forward",
  restore: "back",
  replace: "none"
};
var Visit = class {
  identifier = uuid();
  // Required by turbo-ios
  timingMetrics = {};
  followedRedirect = false;
  historyChanged = false;
  scrolled = false;
  shouldCacheSnapshot = true;
  acceptsStreamResponse = false;
  snapshotCached = false;
  state = VisitState.initialized;
  viewTransitioner = new ViewTransitioner();
  constructor(delegate, location2, restorationIdentifier, options = {}) {
    this.delegate = delegate;
    this.location = location2;
    this.restorationIdentifier = restorationIdentifier || uuid();
    const {
      action,
      historyChanged,
      referrer,
      snapshot,
      snapshotHTML,
      response,
      visitCachedSnapshot,
      willRender,
      updateHistory,
      shouldCacheSnapshot,
      acceptsStreamResponse,
      direction
    } = {
      ...defaultOptions,
      ...options
    };
    this.action = action;
    this.historyChanged = historyChanged;
    this.referrer = referrer;
    this.snapshot = snapshot;
    this.snapshotHTML = snapshotHTML;
    this.response = response;
    this.isSamePage = this.delegate.locationWithActionIsSamePage(this.location, this.action);
    this.isPageRefresh = this.view.isPageRefresh(this);
    this.visitCachedSnapshot = visitCachedSnapshot;
    this.willRender = willRender;
    this.updateHistory = updateHistory;
    this.scrolled = !willRender;
    this.shouldCacheSnapshot = shouldCacheSnapshot;
    this.acceptsStreamResponse = acceptsStreamResponse;
    this.direction = direction || Direction[action];
  }
  get adapter() {
    return this.delegate.adapter;
  }
  get view() {
    return this.delegate.view;
  }
  get history() {
    return this.delegate.history;
  }
  get restorationData() {
    return this.history.getRestorationDataForIdentifier(this.restorationIdentifier);
  }
  get silent() {
    return this.isSamePage;
  }
  start() {
    if (this.state == VisitState.initialized) {
      this.recordTimingMetric(TimingMetric.visitStart);
      this.state = VisitState.started;
      this.adapter.visitStarted(this);
      this.delegate.visitStarted(this);
    }
  }
  cancel() {
    if (this.state == VisitState.started) {
      if (this.request) {
        this.request.cancel();
      }
      this.cancelRender();
      this.state = VisitState.canceled;
    }
  }
  complete() {
    if (this.state == VisitState.started) {
      this.recordTimingMetric(TimingMetric.visitEnd);
      this.adapter.visitCompleted(this);
      this.state = VisitState.completed;
      this.followRedirect();
      if (!this.followedRedirect) {
        this.delegate.visitCompleted(this);
      }
    }
  }
  fail() {
    if (this.state == VisitState.started) {
      this.state = VisitState.failed;
      this.adapter.visitFailed(this);
      this.delegate.visitCompleted(this);
    }
  }
  changeHistory() {
    if (!this.historyChanged && this.updateHistory) {
      const actionForHistory = this.location.href === this.referrer?.href ? "replace" : this.action;
      const method = getHistoryMethodForAction(actionForHistory);
      this.history.update(method, this.location, this.restorationIdentifier);
      this.historyChanged = true;
    }
  }
  issueRequest() {
    if (this.hasPreloadedResponse()) {
      this.simulateRequest();
    } else if (this.shouldIssueRequest() && !this.request) {
      this.request = new FetchRequest(this, FetchMethod.get, this.location);
      this.request.perform();
    }
  }
  simulateRequest() {
    if (this.response) {
      this.startRequest();
      this.recordResponse();
      this.finishRequest();
    }
  }
  startRequest() {
    this.recordTimingMetric(TimingMetric.requestStart);
    this.adapter.visitRequestStarted(this);
  }
  recordResponse(response = this.response) {
    this.response = response;
    if (response) {
      const { statusCode } = response;
      if (isSuccessful(statusCode)) {
        this.adapter.visitRequestCompleted(this);
      } else {
        this.adapter.visitRequestFailedWithStatusCode(this, statusCode);
      }
    }
  }
  finishRequest() {
    this.recordTimingMetric(TimingMetric.requestEnd);
    this.adapter.visitRequestFinished(this);
  }
  loadResponse() {
    if (this.response) {
      const { statusCode, responseHTML } = this.response;
      this.render(async () => {
        if (this.shouldCacheSnapshot) this.cacheSnapshot();
        if (this.view.renderPromise) await this.view.renderPromise;
        if (isSuccessful(statusCode) && responseHTML != null) {
          const snapshot = PageSnapshot.fromHTMLString(responseHTML);
          await this.renderPageSnapshot(snapshot, false);
          this.adapter.visitRendered(this);
          this.complete();
        } else {
          await this.view.renderError(PageSnapshot.fromHTMLString(responseHTML), this);
          this.adapter.visitRendered(this);
          this.fail();
        }
      });
    }
  }
  getCachedSnapshot() {
    const snapshot = this.view.getCachedSnapshotForLocation(this.location) || this.getPreloadedSnapshot();
    if (snapshot && (!getAnchor(this.location) || snapshot.hasAnchor(getAnchor(this.location)))) {
      if (this.action == "restore" || snapshot.isPreviewable) {
        return snapshot;
      }
    }
  }
  getPreloadedSnapshot() {
    if (this.snapshotHTML) {
      return PageSnapshot.fromHTMLString(this.snapshotHTML);
    }
  }
  hasCachedSnapshot() {
    return this.getCachedSnapshot() != null;
  }
  loadCachedSnapshot() {
    const snapshot = this.getCachedSnapshot();
    if (snapshot) {
      const isPreview = this.shouldIssueRequest();
      this.render(async () => {
        this.cacheSnapshot();
        if (this.isSamePage || this.isPageRefresh) {
          this.adapter.visitRendered(this);
        } else {
          if (this.view.renderPromise) await this.view.renderPromise;
          await this.renderPageSnapshot(snapshot, isPreview);
          this.adapter.visitRendered(this);
          if (!isPreview) {
            this.complete();
          }
        }
      });
    }
  }
  followRedirect() {
    if (this.redirectedToLocation && !this.followedRedirect && this.response?.redirected) {
      this.adapter.visitProposedToLocation(this.redirectedToLocation, {
        action: "replace",
        response: this.response,
        shouldCacheSnapshot: false,
        willRender: false
      });
      this.followedRedirect = true;
    }
  }
  goToSamePageAnchor() {
    if (this.isSamePage) {
      this.render(async () => {
        this.cacheSnapshot();
        this.performScroll();
        this.changeHistory();
        this.adapter.visitRendered(this);
      });
    }
  }
  // Fetch request delegate
  prepareRequest(request) {
    if (this.acceptsStreamResponse) {
      request.acceptResponseType(StreamMessage.contentType);
    }
  }
  requestStarted() {
    this.startRequest();
  }
  requestPreventedHandlingResponse(_request, _response) {
  }
  async requestSucceededWithResponse(request, response) {
    const responseHTML = await response.responseHTML;
    const { redirected, statusCode } = response;
    if (responseHTML == void 0) {
      this.recordResponse({
        statusCode: SystemStatusCode.contentTypeMismatch,
        redirected
      });
    } else {
      this.redirectedToLocation = response.redirected ? response.location : void 0;
      this.recordResponse({ statusCode, responseHTML, redirected });
    }
  }
  async requestFailedWithResponse(request, response) {
    const responseHTML = await response.responseHTML;
    const { redirected, statusCode } = response;
    if (responseHTML == void 0) {
      this.recordResponse({
        statusCode: SystemStatusCode.contentTypeMismatch,
        redirected
      });
    } else {
      this.recordResponse({ statusCode, responseHTML, redirected });
    }
  }
  requestErrored(_request, _error) {
    this.recordResponse({
      statusCode: SystemStatusCode.networkFailure,
      redirected: false
    });
  }
  requestFinished() {
    this.finishRequest();
  }
  // Scrolling
  performScroll() {
    if (!this.scrolled && !this.view.forceReloaded && !this.view.shouldPreserveScrollPosition(this)) {
      if (this.action == "restore") {
        this.scrollToRestoredPosition() || this.scrollToAnchor() || this.view.scrollToTop();
      } else {
        this.scrollToAnchor() || this.view.scrollToTop();
      }
      if (this.isSamePage) {
        this.delegate.visitScrolledToSamePageLocation(this.view.lastRenderedLocation, this.location);
      }
      this.scrolled = true;
    }
  }
  scrollToRestoredPosition() {
    const { scrollPosition } = this.restorationData;
    if (scrollPosition) {
      this.view.scrollToPosition(scrollPosition);
      return true;
    }
  }
  scrollToAnchor() {
    const anchor = getAnchor(this.location);
    if (anchor != null) {
      this.view.scrollToAnchor(anchor);
      return true;
    }
  }
  // Instrumentation
  recordTimingMetric(metric) {
    this.timingMetrics[metric] = (/* @__PURE__ */ new Date()).getTime();
  }
  getTimingMetrics() {
    return { ...this.timingMetrics };
  }
  // Private
  hasPreloadedResponse() {
    return typeof this.response == "object";
  }
  shouldIssueRequest() {
    if (this.isSamePage) {
      return false;
    } else if (this.action == "restore") {
      return !this.hasCachedSnapshot();
    } else {
      return this.willRender;
    }
  }
  cacheSnapshot() {
    if (!this.snapshotCached) {
      this.view.cacheSnapshot(this.snapshot).then((snapshot) => snapshot && this.visitCachedSnapshot(snapshot));
      this.snapshotCached = true;
    }
  }
  async render(callback) {
    this.cancelRender();
    await new Promise((resolve) => {
      this.frame = document.visibilityState === "hidden" ? setTimeout(() => resolve(), 0) : requestAnimationFrame(() => resolve());
    });
    await callback();
    delete this.frame;
  }
  async renderPageSnapshot(snapshot, isPreview) {
    await this.viewTransitioner.renderChange(this.view.shouldTransitionTo(snapshot), async () => {
      await this.view.renderPage(snapshot, isPreview, this.willRender, this);
      this.performScroll();
    });
  }
  cancelRender() {
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      delete this.frame;
    }
  }
};
function isSuccessful(statusCode) {
  return statusCode >= 200 && statusCode < 300;
}
var BrowserAdapter = class {
  progressBar = new ProgressBar();
  constructor(session2) {
    this.session = session2;
  }
  visitProposedToLocation(location2, options) {
    if (locationIsVisitable(location2, this.navigator.rootLocation)) {
      this.navigator.startVisit(location2, options?.restorationIdentifier || uuid(), options);
    } else {
      window.location.href = location2.toString();
    }
  }
  visitStarted(visit2) {
    this.location = visit2.location;
    this.redirectedToLocation = null;
    visit2.loadCachedSnapshot();
    visit2.issueRequest();
    visit2.goToSamePageAnchor();
  }
  visitRequestStarted(visit2) {
    this.progressBar.setValue(0);
    if (visit2.hasCachedSnapshot() || visit2.action != "restore") {
      this.showVisitProgressBarAfterDelay();
    } else {
      this.showProgressBar();
    }
  }
  visitRequestCompleted(visit2) {
    visit2.loadResponse();
    if (visit2.response.redirected) {
      this.redirectedToLocation = visit2.redirectedToLocation;
    }
  }
  visitRequestFailedWithStatusCode(visit2, statusCode) {
    switch (statusCode) {
      case SystemStatusCode.networkFailure:
      case SystemStatusCode.timeoutFailure:
      case SystemStatusCode.contentTypeMismatch:
        return this.reload({
          reason: "request_failed",
          context: {
            statusCode
          }
        });
      default:
        return visit2.loadResponse();
    }
  }
  visitRequestFinished(_visit) {
  }
  visitCompleted(_visit) {
    this.progressBar.setValue(1);
    this.hideVisitProgressBar();
  }
  pageInvalidated(reason) {
    this.reload(reason);
  }
  visitFailed(_visit) {
    this.progressBar.setValue(1);
    this.hideVisitProgressBar();
  }
  visitRendered(_visit) {
  }
  // Link prefetching
  linkPrefetchingIsEnabledForLocation(location2) {
    return true;
  }
  // Form Submission Delegate
  formSubmissionStarted(_formSubmission) {
    this.progressBar.setValue(0);
    this.showFormProgressBarAfterDelay();
  }
  formSubmissionFinished(_formSubmission) {
    this.progressBar.setValue(1);
    this.hideFormProgressBar();
  }
  // Private
  showVisitProgressBarAfterDelay() {
    this.visitProgressBarTimeout = window.setTimeout(this.showProgressBar, this.session.progressBarDelay);
  }
  hideVisitProgressBar() {
    this.progressBar.hide();
    if (this.visitProgressBarTimeout != null) {
      window.clearTimeout(this.visitProgressBarTimeout);
      delete this.visitProgressBarTimeout;
    }
  }
  showFormProgressBarAfterDelay() {
    if (this.formProgressBarTimeout == null) {
      this.formProgressBarTimeout = window.setTimeout(this.showProgressBar, this.session.progressBarDelay);
    }
  }
  hideFormProgressBar() {
    this.progressBar.hide();
    if (this.formProgressBarTimeout != null) {
      window.clearTimeout(this.formProgressBarTimeout);
      delete this.formProgressBarTimeout;
    }
  }
  showProgressBar = () => {
    this.progressBar.show();
  };
  reload(reason) {
    dispatch("turbo:reload", { detail: reason });
    window.location.href = (this.redirectedToLocation || this.location)?.toString() || window.location.href;
  }
  get navigator() {
    return this.session.navigator;
  }
};
var CacheObserver = class {
  selector = "[data-turbo-temporary]";
  deprecatedSelector = "[data-turbo-cache=false]";
  started = false;
  start() {
    if (!this.started) {
      this.started = true;
      addEventListener("turbo:before-cache", this.removeTemporaryElements, false);
    }
  }
  stop() {
    if (this.started) {
      this.started = false;
      removeEventListener("turbo:before-cache", this.removeTemporaryElements, false);
    }
  }
  removeTemporaryElements = (_event) => {
    for (const element of this.temporaryElements) {
      element.remove();
    }
  };
  get temporaryElements() {
    return [...document.querySelectorAll(this.selector), ...this.temporaryElementsWithDeprecation];
  }
  get temporaryElementsWithDeprecation() {
    const elements = document.querySelectorAll(this.deprecatedSelector);
    if (elements.length) {
      console.warn(
        `The ${this.deprecatedSelector} selector is deprecated and will be removed in a future version. Use ${this.selector} instead.`
      );
    }
    return [...elements];
  }
};
var FrameRedirector = class {
  constructor(session2, element) {
    this.session = session2;
    this.element = element;
    this.linkInterceptor = new LinkInterceptor(this, element);
    this.formSubmitObserver = new FormSubmitObserver(this, element);
  }
  start() {
    this.linkInterceptor.start();
    this.formSubmitObserver.start();
  }
  stop() {
    this.linkInterceptor.stop();
    this.formSubmitObserver.stop();
  }
  // Link interceptor delegate
  shouldInterceptLinkClick(element, _location, _event) {
    return this.#shouldRedirect(element);
  }
  linkClickIntercepted(element, url, event) {
    const frame = this.#findFrameElement(element);
    if (frame) {
      frame.delegate.linkClickIntercepted(element, url, event);
    }
  }
  // Form submit observer delegate
  willSubmitForm(element, submitter2) {
    return element.closest("turbo-frame") == null && this.#shouldSubmit(element, submitter2) && this.#shouldRedirect(element, submitter2);
  }
  formSubmitted(element, submitter2) {
    const frame = this.#findFrameElement(element, submitter2);
    if (frame) {
      frame.delegate.formSubmitted(element, submitter2);
    }
  }
  #shouldSubmit(form, submitter2) {
    const action = getAction$1(form, submitter2);
    const meta = this.element.ownerDocument.querySelector(`meta[name="turbo-root"]`);
    const rootLocation = expandURL(meta?.content ?? "/");
    return this.#shouldRedirect(form, submitter2) && locationIsVisitable(action, rootLocation);
  }
  #shouldRedirect(element, submitter2) {
    const isNavigatable = element instanceof HTMLFormElement ? this.session.submissionIsNavigatable(element, submitter2) : this.session.elementIsNavigatable(element);
    if (isNavigatable) {
      const frame = this.#findFrameElement(element, submitter2);
      return frame ? frame != element.closest("turbo-frame") : false;
    } else {
      return false;
    }
  }
  #findFrameElement(element, submitter2) {
    const id = submitter2?.getAttribute("data-turbo-frame") || element.getAttribute("data-turbo-frame");
    if (id && id != "_top") {
      const frame = this.element.querySelector(`#${id}:not([disabled])`);
      if (frame instanceof FrameElement) {
        return frame;
      }
    }
  }
};
var History = class {
  location;
  restorationIdentifier = uuid();
  restorationData = {};
  started = false;
  pageLoaded = false;
  currentIndex = 0;
  constructor(delegate) {
    this.delegate = delegate;
  }
  start() {
    if (!this.started) {
      addEventListener("popstate", this.onPopState, false);
      addEventListener("load", this.onPageLoad, false);
      this.currentIndex = history.state?.turbo?.restorationIndex || 0;
      this.started = true;
      this.replace(new URL(window.location.href));
    }
  }
  stop() {
    if (this.started) {
      removeEventListener("popstate", this.onPopState, false);
      removeEventListener("load", this.onPageLoad, false);
      this.started = false;
    }
  }
  push(location2, restorationIdentifier) {
    this.update(history.pushState, location2, restorationIdentifier);
  }
  replace(location2, restorationIdentifier) {
    this.update(history.replaceState, location2, restorationIdentifier);
  }
  update(method, location2, restorationIdentifier = uuid()) {
    if (method === history.pushState) ++this.currentIndex;
    const state = { turbo: { restorationIdentifier, restorationIndex: this.currentIndex } };
    method.call(history, state, "", location2.href);
    this.location = location2;
    this.restorationIdentifier = restorationIdentifier;
  }
  // Restoration data
  getRestorationDataForIdentifier(restorationIdentifier) {
    return this.restorationData[restorationIdentifier] || {};
  }
  updateRestorationData(additionalData) {
    const { restorationIdentifier } = this;
    const restorationData = this.restorationData[restorationIdentifier];
    this.restorationData[restorationIdentifier] = {
      ...restorationData,
      ...additionalData
    };
  }
  // Scroll restoration
  assumeControlOfScrollRestoration() {
    if (!this.previousScrollRestoration) {
      this.previousScrollRestoration = history.scrollRestoration ?? "auto";
      history.scrollRestoration = "manual";
    }
  }
  relinquishControlOfScrollRestoration() {
    if (this.previousScrollRestoration) {
      history.scrollRestoration = this.previousScrollRestoration;
      delete this.previousScrollRestoration;
    }
  }
  // Event handlers
  onPopState = (event) => {
    if (this.shouldHandlePopState()) {
      const { turbo } = event.state || {};
      if (turbo) {
        this.location = new URL(window.location.href);
        const { restorationIdentifier, restorationIndex } = turbo;
        this.restorationIdentifier = restorationIdentifier;
        const direction = restorationIndex > this.currentIndex ? "forward" : "back";
        this.delegate.historyPoppedToLocationWithRestorationIdentifierAndDirection(this.location, restorationIdentifier, direction);
        this.currentIndex = restorationIndex;
      }
    }
  };
  onPageLoad = async (_event) => {
    await nextMicrotask();
    this.pageLoaded = true;
  };
  // Private
  shouldHandlePopState() {
    return this.pageIsLoaded();
  }
  pageIsLoaded() {
    return this.pageLoaded || document.readyState == "complete";
  }
};
var LinkPrefetchObserver = class {
  started = false;
  #prefetchedLink = null;
  constructor(delegate, eventTarget) {
    this.delegate = delegate;
    this.eventTarget = eventTarget;
  }
  start() {
    if (this.started) return;
    if (this.eventTarget.readyState === "loading") {
      this.eventTarget.addEventListener("DOMContentLoaded", this.#enable, { once: true });
    } else {
      this.#enable();
    }
  }
  stop() {
    if (!this.started) return;
    this.eventTarget.removeEventListener("mouseenter", this.#tryToPrefetchRequest, {
      capture: true,
      passive: true
    });
    this.eventTarget.removeEventListener("mouseleave", this.#cancelRequestIfObsolete, {
      capture: true,
      passive: true
    });
    this.eventTarget.removeEventListener("turbo:before-fetch-request", this.#tryToUsePrefetchedRequest, true);
    this.started = false;
  }
  #enable = () => {
    this.eventTarget.addEventListener("mouseenter", this.#tryToPrefetchRequest, {
      capture: true,
      passive: true
    });
    this.eventTarget.addEventListener("mouseleave", this.#cancelRequestIfObsolete, {
      capture: true,
      passive: true
    });
    this.eventTarget.addEventListener("turbo:before-fetch-request", this.#tryToUsePrefetchedRequest, true);
    this.started = true;
  };
  #tryToPrefetchRequest = (event) => {
    if (getMetaContent("turbo-prefetch") === "false") return;
    const target = event.target;
    const isLink = target.matches && target.matches("a[href]:not([target^=_]):not([download])");
    if (isLink && this.#isPrefetchable(target)) {
      const link = target;
      const location2 = getLocationForLink(link);
      if (this.delegate.canPrefetchRequestToLocation(link, location2)) {
        this.#prefetchedLink = link;
        const fetchRequest = new FetchRequest(
          this,
          FetchMethod.get,
          location2,
          new URLSearchParams(),
          target
        );
        fetchRequest.fetchOptions.priority = "low";
        prefetchCache.setLater(location2.toString(), fetchRequest, this.#cacheTtl);
      }
    }
  };
  #cancelRequestIfObsolete = (event) => {
    if (event.target === this.#prefetchedLink) this.#cancelPrefetchRequest();
  };
  #cancelPrefetchRequest = () => {
    prefetchCache.clear();
    this.#prefetchedLink = null;
  };
  #tryToUsePrefetchedRequest = (event) => {
    if (event.target.tagName !== "FORM" && event.detail.fetchOptions.method === "GET") {
      const cached = prefetchCache.get(event.detail.url.toString());
      if (cached) {
        event.detail.fetchRequest = cached;
      }
      prefetchCache.clear();
    }
  };
  prepareRequest(request) {
    const link = request.target;
    request.headers["X-Sec-Purpose"] = "prefetch";
    const turboFrame = link.closest("turbo-frame");
    const turboFrameTarget = link.getAttribute("data-turbo-frame") || turboFrame?.getAttribute("target") || turboFrame?.id;
    if (turboFrameTarget && turboFrameTarget !== "_top") {
      request.headers["Turbo-Frame"] = turboFrameTarget;
    }
  }
  // Fetch request interface
  requestSucceededWithResponse() {
  }
  requestStarted(fetchRequest) {
  }
  requestErrored(fetchRequest) {
  }
  requestFinished(fetchRequest) {
  }
  requestPreventedHandlingResponse(fetchRequest, fetchResponse) {
  }
  requestFailedWithResponse(fetchRequest, fetchResponse) {
  }
  get #cacheTtl() {
    return Number(getMetaContent("turbo-prefetch-cache-time")) || cacheTtl;
  }
  #isPrefetchable(link) {
    const href = link.getAttribute("href");
    if (!href) return false;
    if (unfetchableLink(link)) return false;
    if (linkToTheSamePage(link)) return false;
    if (linkOptsOut(link)) return false;
    if (nonSafeLink(link)) return false;
    if (eventPrevented(link)) return false;
    return true;
  }
};
var unfetchableLink = (link) => {
  return link.origin !== document.location.origin || !["http:", "https:"].includes(link.protocol) || link.hasAttribute("target");
};
var linkToTheSamePage = (link) => {
  return link.pathname + link.search === document.location.pathname + document.location.search || link.href.startsWith("#");
};
var linkOptsOut = (link) => {
  if (link.getAttribute("data-turbo-prefetch") === "false") return true;
  if (link.getAttribute("data-turbo") === "false") return true;
  const turboPrefetchParent = findClosestRecursively(link, "[data-turbo-prefetch]");
  if (turboPrefetchParent && turboPrefetchParent.getAttribute("data-turbo-prefetch") === "false") return true;
  return false;
};
var nonSafeLink = (link) => {
  const turboMethod = link.getAttribute("data-turbo-method");
  if (turboMethod && turboMethod.toLowerCase() !== "get") return true;
  if (isUJS(link)) return true;
  if (link.hasAttribute("data-turbo-confirm")) return true;
  if (link.hasAttribute("data-turbo-stream")) return true;
  return false;
};
var isUJS = (link) => {
  return link.hasAttribute("data-remote") || link.hasAttribute("data-behavior") || link.hasAttribute("data-confirm") || link.hasAttribute("data-method");
};
var eventPrevented = (link) => {
  const event = dispatch("turbo:before-prefetch", { target: link, cancelable: true });
  return event.defaultPrevented;
};
var Navigator = class {
  constructor(delegate) {
    this.delegate = delegate;
  }
  proposeVisit(location2, options = {}) {
    if (this.delegate.allowsVisitingLocationWithAction(location2, options.action)) {
      this.delegate.visitProposedToLocation(location2, options);
    }
  }
  startVisit(locatable, restorationIdentifier, options = {}) {
    this.stop();
    this.currentVisit = new Visit(this, expandURL(locatable), restorationIdentifier, {
      referrer: this.location,
      ...options
    });
    this.currentVisit.start();
  }
  submitForm(form, submitter2) {
    this.stop();
    this.formSubmission = new FormSubmission(this, form, submitter2, true);
    this.formSubmission.start();
  }
  stop() {
    if (this.formSubmission) {
      this.formSubmission.stop();
      delete this.formSubmission;
    }
    if (this.currentVisit) {
      this.currentVisit.cancel();
      delete this.currentVisit;
    }
  }
  get adapter() {
    return this.delegate.adapter;
  }
  get view() {
    return this.delegate.view;
  }
  get rootLocation() {
    return this.view.snapshot.rootLocation;
  }
  get history() {
    return this.delegate.history;
  }
  // Form submission delegate
  formSubmissionStarted(formSubmission) {
    if (typeof this.adapter.formSubmissionStarted === "function") {
      this.adapter.formSubmissionStarted(formSubmission);
    }
  }
  async formSubmissionSucceededWithResponse(formSubmission, fetchResponse) {
    if (formSubmission == this.formSubmission) {
      const responseHTML = await fetchResponse.responseHTML;
      if (responseHTML) {
        const shouldCacheSnapshot = formSubmission.isSafe;
        if (!shouldCacheSnapshot) {
          this.view.clearSnapshotCache();
        }
        const { statusCode, redirected } = fetchResponse;
        const action = this.#getActionForFormSubmission(formSubmission, fetchResponse);
        const visitOptions = {
          action,
          shouldCacheSnapshot,
          response: { statusCode, responseHTML, redirected }
        };
        this.proposeVisit(fetchResponse.location, visitOptions);
      }
    }
  }
  async formSubmissionFailedWithResponse(formSubmission, fetchResponse) {
    const responseHTML = await fetchResponse.responseHTML;
    if (responseHTML) {
      const snapshot = PageSnapshot.fromHTMLString(responseHTML);
      if (fetchResponse.serverError) {
        await this.view.renderError(snapshot, this.currentVisit);
      } else {
        await this.view.renderPage(snapshot, false, true, this.currentVisit);
      }
      if (!snapshot.shouldPreserveScrollPosition) {
        this.view.scrollToTop();
      }
      this.view.clearSnapshotCache();
    }
  }
  formSubmissionErrored(formSubmission, error2) {
    console.error(error2);
  }
  formSubmissionFinished(formSubmission) {
    if (typeof this.adapter.formSubmissionFinished === "function") {
      this.adapter.formSubmissionFinished(formSubmission);
    }
  }
  // Link prefetching
  linkPrefetchingIsEnabledForLocation(location2) {
    if (typeof this.adapter.linkPrefetchingIsEnabledForLocation === "function") {
      return this.adapter.linkPrefetchingIsEnabledForLocation(location2);
    }
    return true;
  }
  // Visit delegate
  visitStarted(visit2) {
    this.delegate.visitStarted(visit2);
  }
  visitCompleted(visit2) {
    this.delegate.visitCompleted(visit2);
    delete this.currentVisit;
  }
  locationWithActionIsSamePage(location2, action) {
    const anchor = getAnchor(location2);
    const currentAnchor = getAnchor(this.view.lastRenderedLocation);
    const isRestorationToTop = action === "restore" && typeof anchor === "undefined";
    return action !== "replace" && getRequestURL(location2) === getRequestURL(this.view.lastRenderedLocation) && (isRestorationToTop || anchor != null && anchor !== currentAnchor);
  }
  visitScrolledToSamePageLocation(oldURL, newURL) {
    this.delegate.visitScrolledToSamePageLocation(oldURL, newURL);
  }
  // Visits
  get location() {
    return this.history.location;
  }
  get restorationIdentifier() {
    return this.history.restorationIdentifier;
  }
  #getActionForFormSubmission(formSubmission, fetchResponse) {
    const { submitter: submitter2, formElement } = formSubmission;
    return getVisitAction(submitter2, formElement) || this.#getDefaultAction(fetchResponse);
  }
  #getDefaultAction(fetchResponse) {
    const sameLocationRedirect = fetchResponse.redirected && fetchResponse.location.href === this.location?.href;
    return sameLocationRedirect ? "replace" : "advance";
  }
};
var PageStage = {
  initial: 0,
  loading: 1,
  interactive: 2,
  complete: 3
};
var PageObserver = class {
  stage = PageStage.initial;
  started = false;
  constructor(delegate) {
    this.delegate = delegate;
  }
  start() {
    if (!this.started) {
      if (this.stage == PageStage.initial) {
        this.stage = PageStage.loading;
      }
      document.addEventListener("readystatechange", this.interpretReadyState, false);
      addEventListener("pagehide", this.pageWillUnload, false);
      this.started = true;
    }
  }
  stop() {
    if (this.started) {
      document.removeEventListener("readystatechange", this.interpretReadyState, false);
      removeEventListener("pagehide", this.pageWillUnload, false);
      this.started = false;
    }
  }
  interpretReadyState = () => {
    const { readyState } = this;
    if (readyState == "interactive") {
      this.pageIsInteractive();
    } else if (readyState == "complete") {
      this.pageIsComplete();
    }
  };
  pageIsInteractive() {
    if (this.stage == PageStage.loading) {
      this.stage = PageStage.interactive;
      this.delegate.pageBecameInteractive();
    }
  }
  pageIsComplete() {
    this.pageIsInteractive();
    if (this.stage == PageStage.interactive) {
      this.stage = PageStage.complete;
      this.delegate.pageLoaded();
    }
  }
  pageWillUnload = () => {
    this.delegate.pageWillUnload();
  };
  get readyState() {
    return document.readyState;
  }
};
var ScrollObserver = class {
  started = false;
  constructor(delegate) {
    this.delegate = delegate;
  }
  start() {
    if (!this.started) {
      addEventListener("scroll", this.onScroll, false);
      this.onScroll();
      this.started = true;
    }
  }
  stop() {
    if (this.started) {
      removeEventListener("scroll", this.onScroll, false);
      this.started = false;
    }
  }
  onScroll = () => {
    this.updatePosition({ x: window.pageXOffset, y: window.pageYOffset });
  };
  // Private
  updatePosition(position) {
    this.delegate.scrollPositionChanged(position);
  }
};
var StreamMessageRenderer = class {
  render({ fragment }) {
    Bardo.preservingPermanentElements(this, getPermanentElementMapForFragment(fragment), () => {
      withAutofocusFromFragment(fragment, () => {
        withPreservedFocus(() => {
          document.documentElement.appendChild(fragment);
        });
      });
    });
  }
  // Bardo delegate
  enteringBardo(currentPermanentElement, newPermanentElement) {
    newPermanentElement.replaceWith(currentPermanentElement.cloneNode(true));
  }
  leavingBardo() {
  }
};
function getPermanentElementMapForFragment(fragment) {
  const permanentElementsInDocument = queryPermanentElementsAll(document.documentElement);
  const permanentElementMap = {};
  for (const permanentElementInDocument of permanentElementsInDocument) {
    const { id } = permanentElementInDocument;
    for (const streamElement of fragment.querySelectorAll("turbo-stream")) {
      const elementInStream = getPermanentElementById(streamElement.templateElement.content, id);
      if (elementInStream) {
        permanentElementMap[id] = [permanentElementInDocument, elementInStream];
      }
    }
  }
  return permanentElementMap;
}
async function withAutofocusFromFragment(fragment, callback) {
  const generatedID = `turbo-stream-autofocus-${uuid()}`;
  const turboStreams = fragment.querySelectorAll("turbo-stream");
  const elementWithAutofocus = firstAutofocusableElementInStreams(turboStreams);
  let willAutofocusId = null;
  if (elementWithAutofocus) {
    if (elementWithAutofocus.id) {
      willAutofocusId = elementWithAutofocus.id;
    } else {
      willAutofocusId = generatedID;
    }
    elementWithAutofocus.id = willAutofocusId;
  }
  callback();
  await nextRepaint();
  const hasNoActiveElement = document.activeElement == null || document.activeElement == document.body;
  if (hasNoActiveElement && willAutofocusId) {
    const elementToAutofocus = document.getElementById(willAutofocusId);
    if (elementIsFocusable(elementToAutofocus)) {
      elementToAutofocus.focus();
    }
    if (elementToAutofocus && elementToAutofocus.id == generatedID) {
      elementToAutofocus.removeAttribute("id");
    }
  }
}
async function withPreservedFocus(callback) {
  const [activeElementBeforeRender, activeElementAfterRender] = await around(callback, () => document.activeElement);
  const restoreFocusTo = activeElementBeforeRender && activeElementBeforeRender.id;
  if (restoreFocusTo) {
    const elementToFocus = document.getElementById(restoreFocusTo);
    if (elementIsFocusable(elementToFocus) && elementToFocus != activeElementAfterRender) {
      elementToFocus.focus();
    }
  }
}
function firstAutofocusableElementInStreams(nodeListOfStreamElements) {
  for (const streamElement of nodeListOfStreamElements) {
    const elementWithAutofocus = queryAutofocusableElement(streamElement.templateElement.content);
    if (elementWithAutofocus) return elementWithAutofocus;
  }
  return null;
}
var StreamObserver = class {
  sources = /* @__PURE__ */ new Set();
  #started = false;
  constructor(delegate) {
    this.delegate = delegate;
  }
  start() {
    if (!this.#started) {
      this.#started = true;
      addEventListener("turbo:before-fetch-response", this.inspectFetchResponse, false);
    }
  }
  stop() {
    if (this.#started) {
      this.#started = false;
      removeEventListener("turbo:before-fetch-response", this.inspectFetchResponse, false);
    }
  }
  connectStreamSource(source) {
    if (!this.streamSourceIsConnected(source)) {
      this.sources.add(source);
      source.addEventListener("message", this.receiveMessageEvent, false);
    }
  }
  disconnectStreamSource(source) {
    if (this.streamSourceIsConnected(source)) {
      this.sources.delete(source);
      source.removeEventListener("message", this.receiveMessageEvent, false);
    }
  }
  streamSourceIsConnected(source) {
    return this.sources.has(source);
  }
  inspectFetchResponse = (event) => {
    const response = fetchResponseFromEvent(event);
    if (response && fetchResponseIsStream(response)) {
      event.preventDefault();
      this.receiveMessageResponse(response);
    }
  };
  receiveMessageEvent = (event) => {
    if (this.#started && typeof event.data == "string") {
      this.receiveMessageHTML(event.data);
    }
  };
  async receiveMessageResponse(response) {
    const html = await response.responseHTML;
    if (html) {
      this.receiveMessageHTML(html);
    }
  }
  receiveMessageHTML(html) {
    this.delegate.receivedMessageFromStream(StreamMessage.wrap(html));
  }
};
function fetchResponseFromEvent(event) {
  const fetchResponse = event.detail?.fetchResponse;
  if (fetchResponse instanceof FetchResponse) {
    return fetchResponse;
  }
}
function fetchResponseIsStream(response) {
  const contentType = response.contentType ?? "";
  return contentType.startsWith(StreamMessage.contentType);
}
var ErrorRenderer = class extends Renderer {
  static renderElement(currentElement, newElement) {
    const { documentElement, body } = document;
    documentElement.replaceChild(newElement, body);
  }
  async render() {
    this.replaceHeadAndBody();
    this.activateScriptElements();
  }
  replaceHeadAndBody() {
    const { documentElement, head } = document;
    documentElement.replaceChild(this.newHead, head);
    this.renderElement(this.currentElement, this.newElement);
  }
  activateScriptElements() {
    for (const replaceableElement of this.scriptElements) {
      const parentNode = replaceableElement.parentNode;
      if (parentNode) {
        const element = activateScriptElement(replaceableElement);
        parentNode.replaceChild(element, replaceableElement);
      }
    }
  }
  get newHead() {
    return this.newSnapshot.headSnapshot.element;
  }
  get scriptElements() {
    return document.documentElement.querySelectorAll("script");
  }
};
var PageRenderer = class extends Renderer {
  static renderElement(currentElement, newElement) {
    if (document.body && newElement instanceof HTMLBodyElement) {
      document.body.replaceWith(newElement);
    } else {
      document.documentElement.appendChild(newElement);
    }
  }
  get shouldRender() {
    return this.newSnapshot.isVisitable && this.trackedElementsAreIdentical;
  }
  get reloadReason() {
    if (!this.newSnapshot.isVisitable) {
      return {
        reason: "turbo_visit_control_is_reload"
      };
    }
    if (!this.trackedElementsAreIdentical) {
      return {
        reason: "tracked_element_mismatch"
      };
    }
  }
  async prepareToRender() {
    this.#setLanguage();
    await this.mergeHead();
  }
  async render() {
    if (this.willRender) {
      await this.replaceBody();
    }
  }
  finishRendering() {
    super.finishRendering();
    if (!this.isPreview) {
      this.focusFirstAutofocusableElement();
    }
  }
  get currentHeadSnapshot() {
    return this.currentSnapshot.headSnapshot;
  }
  get newHeadSnapshot() {
    return this.newSnapshot.headSnapshot;
  }
  get newElement() {
    return this.newSnapshot.element;
  }
  #setLanguage() {
    const { documentElement } = this.currentSnapshot;
    const { lang } = this.newSnapshot;
    if (lang) {
      documentElement.setAttribute("lang", lang);
    } else {
      documentElement.removeAttribute("lang");
    }
  }
  async mergeHead() {
    const mergedHeadElements = this.mergeProvisionalElements();
    const newStylesheetElements = this.copyNewHeadStylesheetElements();
    this.copyNewHeadScriptElements();
    await mergedHeadElements;
    await newStylesheetElements;
    if (this.willRender) {
      this.removeUnusedDynamicStylesheetElements();
    }
  }
  async replaceBody() {
    await this.preservingPermanentElements(async () => {
      this.activateNewBody();
      await this.assignNewBody();
    });
  }
  get trackedElementsAreIdentical() {
    return this.currentHeadSnapshot.trackedElementSignature == this.newHeadSnapshot.trackedElementSignature;
  }
  async copyNewHeadStylesheetElements() {
    const loadingElements = [];
    for (const element of this.newHeadStylesheetElements) {
      loadingElements.push(waitForLoad(element));
      document.head.appendChild(element);
    }
    await Promise.all(loadingElements);
  }
  copyNewHeadScriptElements() {
    for (const element of this.newHeadScriptElements) {
      document.head.appendChild(activateScriptElement(element));
    }
  }
  removeUnusedDynamicStylesheetElements() {
    for (const element of this.unusedDynamicStylesheetElements) {
      document.head.removeChild(element);
    }
  }
  async mergeProvisionalElements() {
    const newHeadElements = [...this.newHeadProvisionalElements];
    for (const element of this.currentHeadProvisionalElements) {
      if (!this.isCurrentElementInElementList(element, newHeadElements)) {
        document.head.removeChild(element);
      }
    }
    for (const element of newHeadElements) {
      document.head.appendChild(element);
    }
  }
  isCurrentElementInElementList(element, elementList) {
    for (const [index, newElement] of elementList.entries()) {
      if (element.tagName == "TITLE") {
        if (newElement.tagName != "TITLE") {
          continue;
        }
        if (element.innerHTML == newElement.innerHTML) {
          elementList.splice(index, 1);
          return true;
        }
      }
      if (newElement.isEqualNode(element)) {
        elementList.splice(index, 1);
        return true;
      }
    }
    return false;
  }
  removeCurrentHeadProvisionalElements() {
    for (const element of this.currentHeadProvisionalElements) {
      document.head.removeChild(element);
    }
  }
  copyNewHeadProvisionalElements() {
    for (const element of this.newHeadProvisionalElements) {
      document.head.appendChild(element);
    }
  }
  activateNewBody() {
    document.adoptNode(this.newElement);
    this.activateNewBodyScriptElements();
  }
  activateNewBodyScriptElements() {
    for (const inertScriptElement of this.newBodyScriptElements) {
      const activatedScriptElement = activateScriptElement(inertScriptElement);
      inertScriptElement.replaceWith(activatedScriptElement);
    }
  }
  async assignNewBody() {
    await this.renderElement(this.currentElement, this.newElement);
  }
  get unusedDynamicStylesheetElements() {
    return this.oldHeadStylesheetElements.filter((element) => {
      return element.getAttribute("data-turbo-track") === "dynamic";
    });
  }
  get oldHeadStylesheetElements() {
    return this.currentHeadSnapshot.getStylesheetElementsNotInSnapshot(this.newHeadSnapshot);
  }
  get newHeadStylesheetElements() {
    return this.newHeadSnapshot.getStylesheetElementsNotInSnapshot(this.currentHeadSnapshot);
  }
  get newHeadScriptElements() {
    return this.newHeadSnapshot.getScriptElementsNotInSnapshot(this.currentHeadSnapshot);
  }
  get currentHeadProvisionalElements() {
    return this.currentHeadSnapshot.provisionalElements;
  }
  get newHeadProvisionalElements() {
    return this.newHeadSnapshot.provisionalElements;
  }
  get newBodyScriptElements() {
    return this.newElement.querySelectorAll("script");
  }
};
var MorphingPageRenderer = class extends PageRenderer {
  static renderElement(currentElement, newElement) {
    morphElements(currentElement, newElement, {
      callbacks: {
        beforeNodeMorphed: (node, newNode) => {
          if (shouldRefreshFrameWithMorphing(node, newNode) && !closestFrameReloadableWithMorphing(node)) {
            node.reload();
            return false;
          }
          return true;
        }
      }
    });
    dispatch("turbo:morph", { detail: { currentElement, newElement } });
  }
  async preservingPermanentElements(callback) {
    return await callback();
  }
  get renderMethod() {
    return "morph";
  }
  get shouldAutofocus() {
    return false;
  }
};
var SnapshotCache = class {
  keys = [];
  snapshots = {};
  constructor(size) {
    this.size = size;
  }
  has(location2) {
    return toCacheKey(location2) in this.snapshots;
  }
  get(location2) {
    if (this.has(location2)) {
      const snapshot = this.read(location2);
      this.touch(location2);
      return snapshot;
    }
  }
  put(location2, snapshot) {
    this.write(location2, snapshot);
    this.touch(location2);
    return snapshot;
  }
  clear() {
    this.snapshots = {};
  }
  // Private
  read(location2) {
    return this.snapshots[toCacheKey(location2)];
  }
  write(location2, snapshot) {
    this.snapshots[toCacheKey(location2)] = snapshot;
  }
  touch(location2) {
    const key = toCacheKey(location2);
    const index = this.keys.indexOf(key);
    if (index > -1) this.keys.splice(index, 1);
    this.keys.unshift(key);
    this.trim();
  }
  trim() {
    for (const key of this.keys.splice(this.size)) {
      delete this.snapshots[key];
    }
  }
};
var PageView = class extends View {
  snapshotCache = new SnapshotCache(10);
  lastRenderedLocation = new URL(location.href);
  forceReloaded = false;
  shouldTransitionTo(newSnapshot) {
    return this.snapshot.prefersViewTransitions && newSnapshot.prefersViewTransitions;
  }
  renderPage(snapshot, isPreview = false, willRender = true, visit2) {
    const shouldMorphPage = this.isPageRefresh(visit2) && this.snapshot.shouldMorphPage;
    const rendererClass = shouldMorphPage ? MorphingPageRenderer : PageRenderer;
    const renderer = new rendererClass(this.snapshot, snapshot, isPreview, willRender);
    if (!renderer.shouldRender) {
      this.forceReloaded = true;
    } else {
      visit2?.changeHistory();
    }
    return this.render(renderer);
  }
  renderError(snapshot, visit2) {
    visit2?.changeHistory();
    const renderer = new ErrorRenderer(this.snapshot, snapshot, false);
    return this.render(renderer);
  }
  clearSnapshotCache() {
    this.snapshotCache.clear();
  }
  async cacheSnapshot(snapshot = this.snapshot) {
    if (snapshot.isCacheable) {
      this.delegate.viewWillCacheSnapshot();
      const { lastRenderedLocation: location2 } = this;
      await nextEventLoopTick();
      const cachedSnapshot = snapshot.clone();
      this.snapshotCache.put(location2, cachedSnapshot);
      return cachedSnapshot;
    }
  }
  getCachedSnapshotForLocation(location2) {
    return this.snapshotCache.get(location2);
  }
  isPageRefresh(visit2) {
    return !visit2 || this.lastRenderedLocation.pathname === visit2.location.pathname && visit2.action === "replace";
  }
  shouldPreserveScrollPosition(visit2) {
    return this.isPageRefresh(visit2) && this.snapshot.shouldPreserveScrollPosition;
  }
  get snapshot() {
    return PageSnapshot.fromElement(this.element);
  }
};
var Preloader = class {
  selector = "a[data-turbo-preload]";
  constructor(delegate, snapshotCache) {
    this.delegate = delegate;
    this.snapshotCache = snapshotCache;
  }
  start() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", this.#preloadAll);
    } else {
      this.preloadOnLoadLinksForView(document.body);
    }
  }
  stop() {
    document.removeEventListener("DOMContentLoaded", this.#preloadAll);
  }
  preloadOnLoadLinksForView(element) {
    for (const link of element.querySelectorAll(this.selector)) {
      if (this.delegate.shouldPreloadLink(link)) {
        this.preloadURL(link);
      }
    }
  }
  async preloadURL(link) {
    const location2 = new URL(link.href);
    if (this.snapshotCache.has(location2)) {
      return;
    }
    const fetchRequest = new FetchRequest(this, FetchMethod.get, location2, new URLSearchParams(), link);
    await fetchRequest.perform();
  }
  // Fetch request delegate
  prepareRequest(fetchRequest) {
    fetchRequest.headers["X-Sec-Purpose"] = "prefetch";
  }
  async requestSucceededWithResponse(fetchRequest, fetchResponse) {
    try {
      const responseHTML = await fetchResponse.responseHTML;
      const snapshot = PageSnapshot.fromHTMLString(responseHTML);
      this.snapshotCache.put(fetchRequest.url, snapshot);
    } catch (_) {
    }
  }
  requestStarted(fetchRequest) {
  }
  requestErrored(fetchRequest) {
  }
  requestFinished(fetchRequest) {
  }
  requestPreventedHandlingResponse(fetchRequest, fetchResponse) {
  }
  requestFailedWithResponse(fetchRequest, fetchResponse) {
  }
  #preloadAll = () => {
    this.preloadOnLoadLinksForView(document.body);
  };
};
var Cache = class {
  constructor(session2) {
    this.session = session2;
  }
  clear() {
    this.session.clearCache();
  }
  resetCacheControl() {
    this.#setCacheControl("");
  }
  exemptPageFromCache() {
    this.#setCacheControl("no-cache");
  }
  exemptPageFromPreview() {
    this.#setCacheControl("no-preview");
  }
  #setCacheControl(value) {
    setMetaContent("turbo-cache-control", value);
  }
};
var Session = class {
  navigator = new Navigator(this);
  history = new History(this);
  view = new PageView(this, document.documentElement);
  adapter = new BrowserAdapter(this);
  pageObserver = new PageObserver(this);
  cacheObserver = new CacheObserver();
  linkPrefetchObserver = new LinkPrefetchObserver(this, document);
  linkClickObserver = new LinkClickObserver(this, window);
  formSubmitObserver = new FormSubmitObserver(this, document);
  scrollObserver = new ScrollObserver(this);
  streamObserver = new StreamObserver(this);
  formLinkClickObserver = new FormLinkClickObserver(this, document.documentElement);
  frameRedirector = new FrameRedirector(this, document.documentElement);
  streamMessageRenderer = new StreamMessageRenderer();
  cache = new Cache(this);
  enabled = true;
  started = false;
  #pageRefreshDebouncePeriod = 150;
  constructor(recentRequests2) {
    this.recentRequests = recentRequests2;
    this.preloader = new Preloader(this, this.view.snapshotCache);
    this.debouncedRefresh = this.refresh;
    this.pageRefreshDebouncePeriod = this.pageRefreshDebouncePeriod;
  }
  start() {
    if (!this.started) {
      this.pageObserver.start();
      this.cacheObserver.start();
      this.linkPrefetchObserver.start();
      this.formLinkClickObserver.start();
      this.linkClickObserver.start();
      this.formSubmitObserver.start();
      this.scrollObserver.start();
      this.streamObserver.start();
      this.frameRedirector.start();
      this.history.start();
      this.preloader.start();
      this.started = true;
      this.enabled = true;
    }
  }
  disable() {
    this.enabled = false;
  }
  stop() {
    if (this.started) {
      this.pageObserver.stop();
      this.cacheObserver.stop();
      this.linkPrefetchObserver.stop();
      this.formLinkClickObserver.stop();
      this.linkClickObserver.stop();
      this.formSubmitObserver.stop();
      this.scrollObserver.stop();
      this.streamObserver.stop();
      this.frameRedirector.stop();
      this.history.stop();
      this.preloader.stop();
      this.started = false;
    }
  }
  registerAdapter(adapter) {
    this.adapter = adapter;
  }
  visit(location2, options = {}) {
    const frameElement = options.frame ? document.getElementById(options.frame) : null;
    if (frameElement instanceof FrameElement) {
      const action = options.action || getVisitAction(frameElement);
      frameElement.delegate.proposeVisitIfNavigatedWithAction(frameElement, action);
      frameElement.src = location2.toString();
    } else {
      this.navigator.proposeVisit(expandURL(location2), options);
    }
  }
  refresh(url, requestId) {
    const isRecentRequest = requestId && this.recentRequests.has(requestId);
    const isCurrentUrl = url === document.baseURI;
    if (!isRecentRequest && !this.navigator.currentVisit && isCurrentUrl) {
      this.visit(url, { action: "replace", shouldCacheSnapshot: false });
    }
  }
  connectStreamSource(source) {
    this.streamObserver.connectStreamSource(source);
  }
  disconnectStreamSource(source) {
    this.streamObserver.disconnectStreamSource(source);
  }
  renderStreamMessage(message) {
    this.streamMessageRenderer.render(StreamMessage.wrap(message));
  }
  clearCache() {
    this.view.clearSnapshotCache();
  }
  setProgressBarDelay(delay) {
    console.warn(
      "Please replace `session.setProgressBarDelay(delay)` with `session.progressBarDelay = delay`. The function is deprecated and will be removed in a future version of Turbo.`"
    );
    this.progressBarDelay = delay;
  }
  set progressBarDelay(delay) {
    config.drive.progressBarDelay = delay;
  }
  get progressBarDelay() {
    return config.drive.progressBarDelay;
  }
  set drive(value) {
    config.drive.enabled = value;
  }
  get drive() {
    return config.drive.enabled;
  }
  set formMode(value) {
    config.forms.mode = value;
  }
  get formMode() {
    return config.forms.mode;
  }
  get location() {
    return this.history.location;
  }
  get restorationIdentifier() {
    return this.history.restorationIdentifier;
  }
  get pageRefreshDebouncePeriod() {
    return this.#pageRefreshDebouncePeriod;
  }
  set pageRefreshDebouncePeriod(value) {
    this.refresh = debounce(this.debouncedRefresh.bind(this), value);
    this.#pageRefreshDebouncePeriod = value;
  }
  // Preloader delegate
  shouldPreloadLink(element) {
    const isUnsafe = element.hasAttribute("data-turbo-method");
    const isStream = element.hasAttribute("data-turbo-stream");
    const frameTarget = element.getAttribute("data-turbo-frame");
    const frame = frameTarget == "_top" ? null : document.getElementById(frameTarget) || findClosestRecursively(element, "turbo-frame:not([disabled])");
    if (isUnsafe || isStream || frame instanceof FrameElement) {
      return false;
    } else {
      const location2 = new URL(element.href);
      return this.elementIsNavigatable(element) && locationIsVisitable(location2, this.snapshot.rootLocation);
    }
  }
  // History delegate
  historyPoppedToLocationWithRestorationIdentifierAndDirection(location2, restorationIdentifier, direction) {
    if (this.enabled) {
      this.navigator.startVisit(location2, restorationIdentifier, {
        action: "restore",
        historyChanged: true,
        direction
      });
    } else {
      this.adapter.pageInvalidated({
        reason: "turbo_disabled"
      });
    }
  }
  // Scroll observer delegate
  scrollPositionChanged(position) {
    this.history.updateRestorationData({ scrollPosition: position });
  }
  // Form click observer delegate
  willSubmitFormLinkToLocation(link, location2) {
    return this.elementIsNavigatable(link) && locationIsVisitable(location2, this.snapshot.rootLocation);
  }
  submittedFormLinkToLocation() {
  }
  // Link hover observer delegate
  canPrefetchRequestToLocation(link, location2) {
    return this.elementIsNavigatable(link) && locationIsVisitable(location2, this.snapshot.rootLocation) && this.navigator.linkPrefetchingIsEnabledForLocation(location2);
  }
  // Link click observer delegate
  willFollowLinkToLocation(link, location2, event) {
    return this.elementIsNavigatable(link) && locationIsVisitable(location2, this.snapshot.rootLocation) && this.applicationAllowsFollowingLinkToLocation(link, location2, event);
  }
  followedLinkToLocation(link, location2) {
    const action = this.getActionForLink(link);
    const acceptsStreamResponse = link.hasAttribute("data-turbo-stream");
    this.visit(location2.href, { action, acceptsStreamResponse });
  }
  // Navigator delegate
  allowsVisitingLocationWithAction(location2, action) {
    return this.locationWithActionIsSamePage(location2, action) || this.applicationAllowsVisitingLocation(location2);
  }
  visitProposedToLocation(location2, options) {
    extendURLWithDeprecatedProperties(location2);
    this.adapter.visitProposedToLocation(location2, options);
  }
  // Visit delegate
  visitStarted(visit2) {
    if (!visit2.acceptsStreamResponse) {
      markAsBusy(document.documentElement);
      this.view.markVisitDirection(visit2.direction);
    }
    extendURLWithDeprecatedProperties(visit2.location);
    if (!visit2.silent) {
      this.notifyApplicationAfterVisitingLocation(visit2.location, visit2.action);
    }
  }
  visitCompleted(visit2) {
    this.view.unmarkVisitDirection();
    clearBusyState(document.documentElement);
    this.notifyApplicationAfterPageLoad(visit2.getTimingMetrics());
  }
  locationWithActionIsSamePage(location2, action) {
    return this.navigator.locationWithActionIsSamePage(location2, action);
  }
  visitScrolledToSamePageLocation(oldURL, newURL) {
    this.notifyApplicationAfterVisitingSamePageLocation(oldURL, newURL);
  }
  // Form submit observer delegate
  willSubmitForm(form, submitter2) {
    const action = getAction$1(form, submitter2);
    return this.submissionIsNavigatable(form, submitter2) && locationIsVisitable(expandURL(action), this.snapshot.rootLocation);
  }
  formSubmitted(form, submitter2) {
    this.navigator.submitForm(form, submitter2);
  }
  // Page observer delegate
  pageBecameInteractive() {
    this.view.lastRenderedLocation = this.location;
    this.notifyApplicationAfterPageLoad();
  }
  pageLoaded() {
    this.history.assumeControlOfScrollRestoration();
  }
  pageWillUnload() {
    this.history.relinquishControlOfScrollRestoration();
  }
  // Stream observer delegate
  receivedMessageFromStream(message) {
    this.renderStreamMessage(message);
  }
  // Page view delegate
  viewWillCacheSnapshot() {
    if (!this.navigator.currentVisit?.silent) {
      this.notifyApplicationBeforeCachingSnapshot();
    }
  }
  allowsImmediateRender({ element }, options) {
    const event = this.notifyApplicationBeforeRender(element, options);
    const {
      defaultPrevented,
      detail: { render }
    } = event;
    if (this.view.renderer && render) {
      this.view.renderer.renderElement = render;
    }
    return !defaultPrevented;
  }
  viewRenderedSnapshot(_snapshot, _isPreview, renderMethod) {
    this.view.lastRenderedLocation = this.history.location;
    this.notifyApplicationAfterRender(renderMethod);
  }
  preloadOnLoadLinksForView(element) {
    this.preloader.preloadOnLoadLinksForView(element);
  }
  viewInvalidated(reason) {
    this.adapter.pageInvalidated(reason);
  }
  // Frame element
  frameLoaded(frame) {
    this.notifyApplicationAfterFrameLoad(frame);
  }
  frameRendered(fetchResponse, frame) {
    this.notifyApplicationAfterFrameRender(fetchResponse, frame);
  }
  // Application events
  applicationAllowsFollowingLinkToLocation(link, location2, ev) {
    const event = this.notifyApplicationAfterClickingLinkToLocation(link, location2, ev);
    return !event.defaultPrevented;
  }
  applicationAllowsVisitingLocation(location2) {
    const event = this.notifyApplicationBeforeVisitingLocation(location2);
    return !event.defaultPrevented;
  }
  notifyApplicationAfterClickingLinkToLocation(link, location2, event) {
    return dispatch("turbo:click", {
      target: link,
      detail: { url: location2.href, originalEvent: event },
      cancelable: true
    });
  }
  notifyApplicationBeforeVisitingLocation(location2) {
    return dispatch("turbo:before-visit", {
      detail: { url: location2.href },
      cancelable: true
    });
  }
  notifyApplicationAfterVisitingLocation(location2, action) {
    return dispatch("turbo:visit", { detail: { url: location2.href, action } });
  }
  notifyApplicationBeforeCachingSnapshot() {
    return dispatch("turbo:before-cache");
  }
  notifyApplicationBeforeRender(newBody, options) {
    return dispatch("turbo:before-render", {
      detail: { newBody, ...options },
      cancelable: true
    });
  }
  notifyApplicationAfterRender(renderMethod) {
    return dispatch("turbo:render", { detail: { renderMethod } });
  }
  notifyApplicationAfterPageLoad(timing = {}) {
    return dispatch("turbo:load", {
      detail: { url: this.location.href, timing }
    });
  }
  notifyApplicationAfterVisitingSamePageLocation(oldURL, newURL) {
    dispatchEvent(
      new HashChangeEvent("hashchange", {
        oldURL: oldURL.toString(),
        newURL: newURL.toString()
      })
    );
  }
  notifyApplicationAfterFrameLoad(frame) {
    return dispatch("turbo:frame-load", { target: frame });
  }
  notifyApplicationAfterFrameRender(fetchResponse, frame) {
    return dispatch("turbo:frame-render", {
      detail: { fetchResponse },
      target: frame,
      cancelable: true
    });
  }
  // Helpers
  submissionIsNavigatable(form, submitter2) {
    if (config.forms.mode == "off") {
      return false;
    } else {
      const submitterIsNavigatable = submitter2 ? this.elementIsNavigatable(submitter2) : true;
      if (config.forms.mode == "optin") {
        return submitterIsNavigatable && form.closest('[data-turbo="true"]') != null;
      } else {
        return submitterIsNavigatable && this.elementIsNavigatable(form);
      }
    }
  }
  elementIsNavigatable(element) {
    const container = findClosestRecursively(element, "[data-turbo]");
    const withinFrame = findClosestRecursively(element, "turbo-frame");
    if (config.drive.enabled || withinFrame) {
      if (container) {
        return container.getAttribute("data-turbo") != "false";
      } else {
        return true;
      }
    } else {
      if (container) {
        return container.getAttribute("data-turbo") == "true";
      } else {
        return false;
      }
    }
  }
  // Private
  getActionForLink(link) {
    return getVisitAction(link) || "advance";
  }
  get snapshot() {
    return this.view.snapshot;
  }
};
function extendURLWithDeprecatedProperties(url) {
  Object.defineProperties(url, deprecatedLocationPropertyDescriptors);
}
var deprecatedLocationPropertyDescriptors = {
  absoluteURL: {
    get() {
      return this.toString();
    }
  }
};
var session = new Session(recentRequests);
var { cache, navigator: navigator$1 } = session;
function start() {
  session.start();
}
function registerAdapter(adapter) {
  session.registerAdapter(adapter);
}
function visit(location2, options) {
  session.visit(location2, options);
}
function connectStreamSource(source) {
  session.connectStreamSource(source);
}
function disconnectStreamSource(source) {
  session.disconnectStreamSource(source);
}
function renderStreamMessage(message) {
  session.renderStreamMessage(message);
}
function clearCache() {
  console.warn(
    "Please replace `Turbo.clearCache()` with `Turbo.cache.clear()`. The top-level function is deprecated and will be removed in a future version of Turbo.`"
  );
  session.clearCache();
}
function setProgressBarDelay(delay) {
  console.warn(
    "Please replace `Turbo.setProgressBarDelay(delay)` with `Turbo.config.drive.progressBarDelay = delay`. The top-level function is deprecated and will be removed in a future version of Turbo.`"
  );
  config.drive.progressBarDelay = delay;
}
function setConfirmMethod(confirmMethod) {
  console.warn(
    "Please replace `Turbo.setConfirmMethod(confirmMethod)` with `Turbo.config.forms.confirm = confirmMethod`. The top-level function is deprecated and will be removed in a future version of Turbo.`"
  );
  config.forms.confirm = confirmMethod;
}
function setFormMode(mode) {
  console.warn(
    "Please replace `Turbo.setFormMode(mode)` with `Turbo.config.forms.mode = mode`. The top-level function is deprecated and will be removed in a future version of Turbo.`"
  );
  config.forms.mode = mode;
}
function morphBodyElements(currentBody, newBody) {
  MorphingPageRenderer.renderElement(currentBody, newBody);
}
function morphTurboFrameElements(currentFrame, newFrame) {
  MorphingFrameRenderer.renderElement(currentFrame, newFrame);
}
var Turbo = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  navigator: navigator$1,
  session,
  cache,
  PageRenderer,
  PageSnapshot,
  FrameRenderer,
  fetch: fetchWithTurboHeaders,
  config,
  start,
  registerAdapter,
  visit,
  connectStreamSource,
  disconnectStreamSource,
  renderStreamMessage,
  clearCache,
  setProgressBarDelay,
  setConfirmMethod,
  setFormMode,
  morphBodyElements,
  morphTurboFrameElements,
  morphChildren,
  morphElements
});
var TurboFrameMissingError = class extends Error {
};
var FrameController = class {
  fetchResponseLoaded = (_fetchResponse) => Promise.resolve();
  #currentFetchRequest = null;
  #resolveVisitPromise = () => {
  };
  #connected = false;
  #hasBeenLoaded = false;
  #ignoredAttributes = /* @__PURE__ */ new Set();
  #shouldMorphFrame = false;
  action = null;
  constructor(element) {
    this.element = element;
    this.view = new FrameView(this, this.element);
    this.appearanceObserver = new AppearanceObserver(this, this.element);
    this.formLinkClickObserver = new FormLinkClickObserver(this, this.element);
    this.linkInterceptor = new LinkInterceptor(this, this.element);
    this.restorationIdentifier = uuid();
    this.formSubmitObserver = new FormSubmitObserver(this, this.element);
  }
  // Frame delegate
  connect() {
    if (!this.#connected) {
      this.#connected = true;
      if (this.loadingStyle == FrameLoadingStyle.lazy) {
        this.appearanceObserver.start();
      } else {
        this.#loadSourceURL();
      }
      this.formLinkClickObserver.start();
      this.linkInterceptor.start();
      this.formSubmitObserver.start();
    }
  }
  disconnect() {
    if (this.#connected) {
      this.#connected = false;
      this.appearanceObserver.stop();
      this.formLinkClickObserver.stop();
      this.linkInterceptor.stop();
      this.formSubmitObserver.stop();
    }
  }
  disabledChanged() {
    if (this.loadingStyle == FrameLoadingStyle.eager) {
      this.#loadSourceURL();
    }
  }
  sourceURLChanged() {
    if (this.#isIgnoringChangesTo("src")) return;
    if (this.element.isConnected) {
      this.complete = false;
    }
    if (this.loadingStyle == FrameLoadingStyle.eager || this.#hasBeenLoaded) {
      this.#loadSourceURL();
    }
  }
  sourceURLReloaded() {
    const { refresh, src } = this.element;
    this.#shouldMorphFrame = src && refresh === "morph";
    this.element.removeAttribute("complete");
    this.element.src = null;
    this.element.src = src;
    return this.element.loaded;
  }
  loadingStyleChanged() {
    if (this.loadingStyle == FrameLoadingStyle.lazy) {
      this.appearanceObserver.start();
    } else {
      this.appearanceObserver.stop();
      this.#loadSourceURL();
    }
  }
  async #loadSourceURL() {
    if (this.enabled && this.isActive && !this.complete && this.sourceURL) {
      this.element.loaded = this.#visit(expandURL(this.sourceURL));
      this.appearanceObserver.stop();
      await this.element.loaded;
      this.#hasBeenLoaded = true;
    }
  }
  async loadResponse(fetchResponse) {
    if (fetchResponse.redirected || fetchResponse.succeeded && fetchResponse.isHTML) {
      this.sourceURL = fetchResponse.response.url;
    }
    try {
      const html = await fetchResponse.responseHTML;
      if (html) {
        const document2 = parseHTMLDocument(html);
        const pageSnapshot = PageSnapshot.fromDocument(document2);
        if (pageSnapshot.isVisitable) {
          await this.#loadFrameResponse(fetchResponse, document2);
        } else {
          await this.#handleUnvisitableFrameResponse(fetchResponse);
        }
      }
    } finally {
      this.#shouldMorphFrame = false;
      this.fetchResponseLoaded = () => Promise.resolve();
    }
  }
  // Appearance observer delegate
  elementAppearedInViewport(element) {
    this.proposeVisitIfNavigatedWithAction(element, getVisitAction(element));
    this.#loadSourceURL();
  }
  // Form link click observer delegate
  willSubmitFormLinkToLocation(link) {
    return this.#shouldInterceptNavigation(link);
  }
  submittedFormLinkToLocation(link, _location, form) {
    const frame = this.#findFrameElement(link);
    if (frame) form.setAttribute("data-turbo-frame", frame.id);
  }
  // Link interceptor delegate
  shouldInterceptLinkClick(element, _location, _event) {
    return this.#shouldInterceptNavigation(element);
  }
  linkClickIntercepted(element, location2) {
    this.#navigateFrame(element, location2);
  }
  // Form submit observer delegate
  willSubmitForm(element, submitter2) {
    return element.closest("turbo-frame") == this.element && this.#shouldInterceptNavigation(element, submitter2);
  }
  formSubmitted(element, submitter2) {
    if (this.formSubmission) {
      this.formSubmission.stop();
    }
    this.formSubmission = new FormSubmission(this, element, submitter2);
    const { fetchRequest } = this.formSubmission;
    this.prepareRequest(fetchRequest);
    this.formSubmission.start();
  }
  // Fetch request delegate
  prepareRequest(request) {
    request.headers["Turbo-Frame"] = this.id;
    if (this.currentNavigationElement?.hasAttribute("data-turbo-stream")) {
      request.acceptResponseType(StreamMessage.contentType);
    }
  }
  requestStarted(_request) {
    markAsBusy(this.element);
  }
  requestPreventedHandlingResponse(_request, _response) {
    this.#resolveVisitPromise();
  }
  async requestSucceededWithResponse(request, response) {
    await this.loadResponse(response);
    this.#resolveVisitPromise();
  }
  async requestFailedWithResponse(request, response) {
    await this.loadResponse(response);
    this.#resolveVisitPromise();
  }
  requestErrored(request, error2) {
    console.error(error2);
    this.#resolveVisitPromise();
  }
  requestFinished(_request) {
    clearBusyState(this.element);
  }
  // Form submission delegate
  formSubmissionStarted({ formElement }) {
    markAsBusy(formElement, this.#findFrameElement(formElement));
  }
  formSubmissionSucceededWithResponse(formSubmission, response) {
    const frame = this.#findFrameElement(formSubmission.formElement, formSubmission.submitter);
    frame.delegate.proposeVisitIfNavigatedWithAction(frame, getVisitAction(formSubmission.submitter, formSubmission.formElement, frame));
    frame.delegate.loadResponse(response);
    if (!formSubmission.isSafe) {
      session.clearCache();
    }
  }
  formSubmissionFailedWithResponse(formSubmission, fetchResponse) {
    this.element.delegate.loadResponse(fetchResponse);
    session.clearCache();
  }
  formSubmissionErrored(formSubmission, error2) {
    console.error(error2);
  }
  formSubmissionFinished({ formElement }) {
    clearBusyState(formElement, this.#findFrameElement(formElement));
  }
  // View delegate
  allowsImmediateRender({ element: newFrame }, options) {
    const event = dispatch("turbo:before-frame-render", {
      target: this.element,
      detail: { newFrame, ...options },
      cancelable: true
    });
    const {
      defaultPrevented,
      detail: { render }
    } = event;
    if (this.view.renderer && render) {
      this.view.renderer.renderElement = render;
    }
    return !defaultPrevented;
  }
  viewRenderedSnapshot(_snapshot, _isPreview, _renderMethod) {
  }
  preloadOnLoadLinksForView(element) {
    session.preloadOnLoadLinksForView(element);
  }
  viewInvalidated() {
  }
  // Frame renderer delegate
  willRenderFrame(currentElement, _newElement) {
    this.previousFrameElement = currentElement.cloneNode(true);
  }
  visitCachedSnapshot = ({ element }) => {
    const frame = element.querySelector("#" + this.element.id);
    if (frame && this.previousFrameElement) {
      frame.replaceChildren(...this.previousFrameElement.children);
    }
    delete this.previousFrameElement;
  };
  // Private
  async #loadFrameResponse(fetchResponse, document2) {
    const newFrameElement = await this.extractForeignFrameElement(document2.body);
    const rendererClass = this.#shouldMorphFrame ? MorphingFrameRenderer : FrameRenderer;
    if (newFrameElement) {
      const snapshot = new Snapshot(newFrameElement);
      const renderer = new rendererClass(this, this.view.snapshot, snapshot, false, false);
      if (this.view.renderPromise) await this.view.renderPromise;
      this.changeHistory();
      await this.view.render(renderer);
      this.complete = true;
      session.frameRendered(fetchResponse, this.element);
      session.frameLoaded(this.element);
      await this.fetchResponseLoaded(fetchResponse);
    } else if (this.#willHandleFrameMissingFromResponse(fetchResponse)) {
      this.#handleFrameMissingFromResponse(fetchResponse);
    }
  }
  async #visit(url) {
    const request = new FetchRequest(this, FetchMethod.get, url, new URLSearchParams(), this.element);
    this.#currentFetchRequest?.cancel();
    this.#currentFetchRequest = request;
    return new Promise((resolve) => {
      this.#resolveVisitPromise = () => {
        this.#resolveVisitPromise = () => {
        };
        this.#currentFetchRequest = null;
        resolve();
      };
      request.perform();
    });
  }
  #navigateFrame(element, url, submitter2) {
    const frame = this.#findFrameElement(element, submitter2);
    frame.delegate.proposeVisitIfNavigatedWithAction(frame, getVisitAction(submitter2, element, frame));
    this.#withCurrentNavigationElement(element, () => {
      frame.src = url;
    });
  }
  proposeVisitIfNavigatedWithAction(frame, action = null) {
    this.action = action;
    if (this.action) {
      const pageSnapshot = PageSnapshot.fromElement(frame).clone();
      const { visitCachedSnapshot } = frame.delegate;
      frame.delegate.fetchResponseLoaded = async (fetchResponse) => {
        if (frame.src) {
          const { statusCode, redirected } = fetchResponse;
          const responseHTML = await fetchResponse.responseHTML;
          const response = { statusCode, redirected, responseHTML };
          const options = {
            response,
            visitCachedSnapshot,
            willRender: false,
            updateHistory: false,
            restorationIdentifier: this.restorationIdentifier,
            snapshot: pageSnapshot
          };
          if (this.action) options.action = this.action;
          session.visit(frame.src, options);
        }
      };
    }
  }
  changeHistory() {
    if (this.action) {
      const method = getHistoryMethodForAction(this.action);
      session.history.update(method, expandURL(this.element.src || ""), this.restorationIdentifier);
    }
  }
  async #handleUnvisitableFrameResponse(fetchResponse) {
    console.warn(
      `The response (${fetchResponse.statusCode}) from <turbo-frame id="${this.element.id}"> is performing a full page visit due to turbo-visit-control.`
    );
    await this.#visitResponse(fetchResponse.response);
  }
  #willHandleFrameMissingFromResponse(fetchResponse) {
    this.element.setAttribute("complete", "");
    const response = fetchResponse.response;
    const visit2 = async (url, options) => {
      if (url instanceof Response) {
        this.#visitResponse(url);
      } else {
        session.visit(url, options);
      }
    };
    const event = dispatch("turbo:frame-missing", {
      target: this.element,
      detail: { response, visit: visit2 },
      cancelable: true
    });
    return !event.defaultPrevented;
  }
  #handleFrameMissingFromResponse(fetchResponse) {
    this.view.missing();
    this.#throwFrameMissingError(fetchResponse);
  }
  #throwFrameMissingError(fetchResponse) {
    const message = `The response (${fetchResponse.statusCode}) did not contain the expected <turbo-frame id="${this.element.id}"> and will be ignored. To perform a full page visit instead, set turbo-visit-control to reload.`;
    throw new TurboFrameMissingError(message);
  }
  async #visitResponse(response) {
    const wrapped = new FetchResponse(response);
    const responseHTML = await wrapped.responseHTML;
    const { location: location2, redirected, statusCode } = wrapped;
    return session.visit(location2, { response: { redirected, statusCode, responseHTML } });
  }
  #findFrameElement(element, submitter2) {
    const id = getAttribute("data-turbo-frame", submitter2, element) || this.element.getAttribute("target");
    return getFrameElementById(id) ?? this.element;
  }
  async extractForeignFrameElement(container) {
    let element;
    const id = CSS.escape(this.id);
    try {
      element = activateElement(container.querySelector(`turbo-frame#${id}`), this.sourceURL);
      if (element) {
        return element;
      }
      element = activateElement(container.querySelector(`turbo-frame[src][recurse~=${id}]`), this.sourceURL);
      if (element) {
        await element.loaded;
        return await this.extractForeignFrameElement(element);
      }
    } catch (error2) {
      console.error(error2);
      return new FrameElement();
    }
    return null;
  }
  #formActionIsVisitable(form, submitter2) {
    const action = getAction$1(form, submitter2);
    return locationIsVisitable(expandURL(action), this.rootLocation);
  }
  #shouldInterceptNavigation(element, submitter2) {
    const id = getAttribute("data-turbo-frame", submitter2, element) || this.element.getAttribute("target");
    if (element instanceof HTMLFormElement && !this.#formActionIsVisitable(element, submitter2)) {
      return false;
    }
    if (!this.enabled || id == "_top") {
      return false;
    }
    if (id) {
      const frameElement = getFrameElementById(id);
      if (frameElement) {
        return !frameElement.disabled;
      }
    }
    if (!session.elementIsNavigatable(element)) {
      return false;
    }
    if (submitter2 && !session.elementIsNavigatable(submitter2)) {
      return false;
    }
    return true;
  }
  // Computed properties
  get id() {
    return this.element.id;
  }
  get enabled() {
    return !this.element.disabled;
  }
  get sourceURL() {
    if (this.element.src) {
      return this.element.src;
    }
  }
  set sourceURL(sourceURL) {
    this.#ignoringChangesToAttribute("src", () => {
      this.element.src = sourceURL ?? null;
    });
  }
  get loadingStyle() {
    return this.element.loading;
  }
  get isLoading() {
    return this.formSubmission !== void 0 || this.#resolveVisitPromise() !== void 0;
  }
  get complete() {
    return this.element.hasAttribute("complete");
  }
  set complete(value) {
    if (value) {
      this.element.setAttribute("complete", "");
    } else {
      this.element.removeAttribute("complete");
    }
  }
  get isActive() {
    return this.element.isActive && this.#connected;
  }
  get rootLocation() {
    const meta = this.element.ownerDocument.querySelector(`meta[name="turbo-root"]`);
    const root = meta?.content ?? "/";
    return expandURL(root);
  }
  #isIgnoringChangesTo(attributeName) {
    return this.#ignoredAttributes.has(attributeName);
  }
  #ignoringChangesToAttribute(attributeName, callback) {
    this.#ignoredAttributes.add(attributeName);
    callback();
    this.#ignoredAttributes.delete(attributeName);
  }
  #withCurrentNavigationElement(element, callback) {
    this.currentNavigationElement = element;
    callback();
    delete this.currentNavigationElement;
  }
};
function getFrameElementById(id) {
  if (id != null) {
    const element = document.getElementById(id);
    if (element instanceof FrameElement) {
      return element;
    }
  }
}
function activateElement(element, currentURL) {
  if (element) {
    const src = element.getAttribute("src");
    if (src != null && currentURL != null && urlsAreEqual(src, currentURL)) {
      throw new Error(`Matching <turbo-frame id="${element.id}"> element has a source URL which references itself`);
    }
    if (element.ownerDocument !== document) {
      element = document.importNode(element, true);
    }
    if (element instanceof FrameElement) {
      element.connectedCallback();
      element.disconnectedCallback();
      return element;
    }
  }
}
var StreamActions = {
  after() {
    this.targetElements.forEach((e) => e.parentElement?.insertBefore(this.templateContent, e.nextSibling));
  },
  append() {
    this.removeDuplicateTargetChildren();
    this.targetElements.forEach((e) => e.append(this.templateContent));
  },
  before() {
    this.targetElements.forEach((e) => e.parentElement?.insertBefore(this.templateContent, e));
  },
  prepend() {
    this.removeDuplicateTargetChildren();
    this.targetElements.forEach((e) => e.prepend(this.templateContent));
  },
  remove() {
    this.targetElements.forEach((e) => e.remove());
  },
  replace() {
    const method = this.getAttribute("method");
    this.targetElements.forEach((targetElement) => {
      if (method === "morph") {
        morphElements(targetElement, this.templateContent);
      } else {
        targetElement.replaceWith(this.templateContent);
      }
    });
  },
  update() {
    const method = this.getAttribute("method");
    this.targetElements.forEach((targetElement) => {
      if (method === "morph") {
        morphChildren(targetElement, this.templateContent);
      } else {
        targetElement.innerHTML = "";
        targetElement.append(this.templateContent);
      }
    });
  },
  refresh() {
    session.refresh(this.baseURI, this.requestId);
  }
};
var StreamElement = class _StreamElement extends HTMLElement {
  static async renderElement(newElement) {
    await newElement.performAction();
  }
  async connectedCallback() {
    try {
      await this.render();
    } catch (error2) {
      console.error(error2);
    } finally {
      this.disconnect();
    }
  }
  async render() {
    return this.renderPromise ??= (async () => {
      const event = this.beforeRenderEvent;
      if (this.dispatchEvent(event)) {
        await nextRepaint();
        await event.detail.render(this);
      }
    })();
  }
  disconnect() {
    try {
      this.remove();
    } catch {
    }
  }
  /**
   * Removes duplicate children (by ID)
   */
  removeDuplicateTargetChildren() {
    this.duplicateChildren.forEach((c) => c.remove());
  }
  /**
   * Gets the list of duplicate children (i.e. those with the same ID)
   */
  get duplicateChildren() {
    const existingChildren = this.targetElements.flatMap((e) => [...e.children]).filter((c) => !!c.getAttribute("id"));
    const newChildrenIds = [...this.templateContent?.children || []].filter((c) => !!c.getAttribute("id")).map((c) => c.getAttribute("id"));
    return existingChildren.filter((c) => newChildrenIds.includes(c.getAttribute("id")));
  }
  /**
   * Gets the action function to be performed.
   */
  get performAction() {
    if (this.action) {
      const actionFunction = StreamActions[this.action];
      if (actionFunction) {
        return actionFunction;
      }
      this.#raise("unknown action");
    }
    this.#raise("action attribute is missing");
  }
  /**
   * Gets the target elements which the template will be rendered to.
   */
  get targetElements() {
    if (this.target) {
      return this.targetElementsById;
    } else if (this.targets) {
      return this.targetElementsByQuery;
    } else {
      this.#raise("target or targets attribute is missing");
    }
  }
  /**
   * Gets the contents of the main `<template>`.
   */
  get templateContent() {
    return this.templateElement.content.cloneNode(true);
  }
  /**
   * Gets the main `<template>` used for rendering
   */
  get templateElement() {
    if (this.firstElementChild === null) {
      const template = this.ownerDocument.createElement("template");
      this.appendChild(template);
      return template;
    } else if (this.firstElementChild instanceof HTMLTemplateElement) {
      return this.firstElementChild;
    }
    this.#raise("first child element must be a <template> element");
  }
  /**
   * Gets the current action.
   */
  get action() {
    return this.getAttribute("action");
  }
  /**
   * Gets the current target (an element ID) to which the result will
   * be rendered.
   */
  get target() {
    return this.getAttribute("target");
  }
  /**
   * Gets the current "targets" selector (a CSS selector)
   */
  get targets() {
    return this.getAttribute("targets");
  }
  /**
   * Reads the request-id attribute
   */
  get requestId() {
    return this.getAttribute("request-id");
  }
  #raise(message) {
    throw new Error(`${this.description}: ${message}`);
  }
  get description() {
    return (this.outerHTML.match(/<[^>]+>/) ?? [])[0] ?? "<turbo-stream>";
  }
  get beforeRenderEvent() {
    return new CustomEvent("turbo:before-stream-render", {
      bubbles: true,
      cancelable: true,
      detail: { newStream: this, render: _StreamElement.renderElement }
    });
  }
  get targetElementsById() {
    const element = this.ownerDocument?.getElementById(this.target);
    if (element !== null) {
      return [element];
    } else {
      return [];
    }
  }
  get targetElementsByQuery() {
    const elements = this.ownerDocument?.querySelectorAll(this.targets);
    if (elements.length !== 0) {
      return Array.prototype.slice.call(elements);
    } else {
      return [];
    }
  }
};
var StreamSourceElement = class extends HTMLElement {
  streamSource = null;
  connectedCallback() {
    this.streamSource = this.src.match(/^ws{1,2}:/) ? new WebSocket(this.src) : new EventSource(this.src);
    connectStreamSource(this.streamSource);
  }
  disconnectedCallback() {
    if (this.streamSource) {
      this.streamSource.close();
      disconnectStreamSource(this.streamSource);
    }
  }
  get src() {
    return this.getAttribute("src") || "";
  }
};
FrameElement.delegateConstructor = FrameController;
if (customElements.get("turbo-frame") === void 0) {
  customElements.define("turbo-frame", FrameElement);
}
if (customElements.get("turbo-stream") === void 0) {
  customElements.define("turbo-stream", StreamElement);
}
if (customElements.get("turbo-stream-source") === void 0) {
  customElements.define("turbo-stream-source", StreamSourceElement);
}
(() => {
  let element = document.currentScript;
  if (!element) return;
  if (element.hasAttribute("data-turbo-suppress-warning")) return;
  element = element.parentElement;
  while (element) {
    if (element == document.body) {
      return console.warn(
        unindent`
        You are loading Turbo from a <script> element inside the <body> element. This is probably not what you meant to do!

        Load your application’s JavaScript bundle inside the <head> element instead. <script> elements in <body> are evaluated with each page change.

        For more information, see: https://turbo.hotwired.dev/handbook/building#working-with-script-elements

        ——
        Suppress this warning by adding a "data-turbo-suppress-warning" attribute to: %s
      `,
        element.outerHTML
      );
    }
    element = element.parentElement;
  }
})();
window.Turbo = { ...Turbo, StreamActions };
start();

// node_modules/@hotwired/turbo-rails/app/javascript/turbo/cable.js
var consumer;
async function getConsumer() {
  return consumer || setConsumer(createConsumer2().then(setConsumer));
}
function setConsumer(newConsumer) {
  return consumer = newConsumer;
}
async function createConsumer2() {
  const { createConsumer: createConsumer3 } = await Promise.resolve().then(() => (init_src(), src_exports));
  return createConsumer3();
}
async function subscribeTo(channel, mixin) {
  const { subscriptions } = await getConsumer();
  return subscriptions.create(channel, mixin);
}

// node_modules/@hotwired/turbo-rails/app/javascript/turbo/snakeize.js
function walk(obj) {
  if (!obj || typeof obj !== "object") return obj;
  if (obj instanceof Date || obj instanceof RegExp) return obj;
  if (Array.isArray(obj)) return obj.map(walk);
  return Object.keys(obj).reduce(function(acc, key) {
    var camel = key[0].toLowerCase() + key.slice(1).replace(/([A-Z]+)/g, function(m, x) {
      return "_" + x.toLowerCase();
    });
    acc[camel] = walk(obj[key]);
    return acc;
  }, {});
}

// node_modules/@hotwired/turbo-rails/app/javascript/turbo/cable_stream_source_element.js
var TurboCableStreamSourceElement = class extends HTMLElement {
  static observedAttributes = ["channel", "signed-stream-name"];
  async connectedCallback() {
    connectStreamSource(this);
    this.subscription = await subscribeTo(this.channel, {
      received: this.dispatchMessageEvent.bind(this),
      connected: this.subscriptionConnected.bind(this),
      disconnected: this.subscriptionDisconnected.bind(this)
    });
  }
  disconnectedCallback() {
    disconnectStreamSource(this);
    if (this.subscription) this.subscription.unsubscribe();
    this.subscriptionDisconnected();
  }
  attributeChangedCallback() {
    if (this.subscription) {
      this.disconnectedCallback();
      this.connectedCallback();
    }
  }
  dispatchMessageEvent(data) {
    const event = new MessageEvent("message", { data });
    return this.dispatchEvent(event);
  }
  subscriptionConnected() {
    this.setAttribute("connected", "");
  }
  subscriptionDisconnected() {
    this.removeAttribute("connected");
  }
  get channel() {
    const channel = this.getAttribute("channel");
    const signed_stream_name = this.getAttribute("signed-stream-name");
    return { channel, signed_stream_name, ...walk({ ...this.dataset }) };
  }
};
if (customElements.get("turbo-cable-stream-source") === void 0) {
  customElements.define("turbo-cable-stream-source", TurboCableStreamSourceElement);
}

// node_modules/@hotwired/turbo-rails/app/javascript/turbo/fetch_requests.js
function encodeMethodIntoRequestBody(event) {
  if (event.target instanceof HTMLFormElement) {
    const { target: form, detail: { fetchOptions } } = event;
    form.addEventListener("turbo:submit-start", ({ detail: { formSubmission: { submitter: submitter2 } } }) => {
      const body = isBodyInit(fetchOptions.body) ? fetchOptions.body : new URLSearchParams();
      const method = determineFetchMethod(submitter2, body, form);
      if (!/get/i.test(method)) {
        if (/post/i.test(method)) {
          body.delete("_method");
        } else {
          body.set("_method", method);
        }
        fetchOptions.method = "post";
      }
    }, { once: true });
  }
}
function determineFetchMethod(submitter2, body, form) {
  const formMethod = determineFormMethod(submitter2);
  const overrideMethod = body.get("_method");
  const method = form.getAttribute("method") || "get";
  if (typeof formMethod == "string") {
    return formMethod;
  } else if (typeof overrideMethod == "string") {
    return overrideMethod;
  } else {
    return method;
  }
}
function determineFormMethod(submitter2) {
  if (submitter2 instanceof HTMLButtonElement || submitter2 instanceof HTMLInputElement) {
    if (submitter2.name === "_method") {
      return submitter2.value;
    } else if (submitter2.hasAttribute("formmethod")) {
      return submitter2.formMethod;
    } else {
      return null;
    }
  } else {
    return null;
  }
}
function isBodyInit(body) {
  return body instanceof FormData || body instanceof URLSearchParams;
}

// node_modules/@hotwired/turbo-rails/app/javascript/turbo/index.js
window.Turbo = turbo_es2017_esm_exports;
addEventListener("turbo:before-fetch-request", encodeMethodIntoRequestBody);

// node_modules/@hotwired/stimulus/dist/stimulus.js
var EventListener = class {
  constructor(eventTarget, eventName, eventOptions) {
    this.eventTarget = eventTarget;
    this.eventName = eventName;
    this.eventOptions = eventOptions;
    this.unorderedBindings = /* @__PURE__ */ new Set();
  }
  connect() {
    this.eventTarget.addEventListener(this.eventName, this, this.eventOptions);
  }
  disconnect() {
    this.eventTarget.removeEventListener(this.eventName, this, this.eventOptions);
  }
  bindingConnected(binding) {
    this.unorderedBindings.add(binding);
  }
  bindingDisconnected(binding) {
    this.unorderedBindings.delete(binding);
  }
  handleEvent(event) {
    const extendedEvent = extendEvent(event);
    for (const binding of this.bindings) {
      if (extendedEvent.immediatePropagationStopped) {
        break;
      } else {
        binding.handleEvent(extendedEvent);
      }
    }
  }
  hasBindings() {
    return this.unorderedBindings.size > 0;
  }
  get bindings() {
    return Array.from(this.unorderedBindings).sort((left, right) => {
      const leftIndex = left.index, rightIndex = right.index;
      return leftIndex < rightIndex ? -1 : leftIndex > rightIndex ? 1 : 0;
    });
  }
};
function extendEvent(event) {
  if ("immediatePropagationStopped" in event) {
    return event;
  } else {
    const { stopImmediatePropagation } = event;
    return Object.assign(event, {
      immediatePropagationStopped: false,
      stopImmediatePropagation() {
        this.immediatePropagationStopped = true;
        stopImmediatePropagation.call(this);
      }
    });
  }
}
var Dispatcher = class {
  constructor(application2) {
    this.application = application2;
    this.eventListenerMaps = /* @__PURE__ */ new Map();
    this.started = false;
  }
  start() {
    if (!this.started) {
      this.started = true;
      this.eventListeners.forEach((eventListener) => eventListener.connect());
    }
  }
  stop() {
    if (this.started) {
      this.started = false;
      this.eventListeners.forEach((eventListener) => eventListener.disconnect());
    }
  }
  get eventListeners() {
    return Array.from(this.eventListenerMaps.values()).reduce((listeners, map) => listeners.concat(Array.from(map.values())), []);
  }
  bindingConnected(binding) {
    this.fetchEventListenerForBinding(binding).bindingConnected(binding);
  }
  bindingDisconnected(binding, clearEventListeners = false) {
    this.fetchEventListenerForBinding(binding).bindingDisconnected(binding);
    if (clearEventListeners)
      this.clearEventListenersForBinding(binding);
  }
  handleError(error2, message, detail = {}) {
    this.application.handleError(error2, `Error ${message}`, detail);
  }
  clearEventListenersForBinding(binding) {
    const eventListener = this.fetchEventListenerForBinding(binding);
    if (!eventListener.hasBindings()) {
      eventListener.disconnect();
      this.removeMappedEventListenerFor(binding);
    }
  }
  removeMappedEventListenerFor(binding) {
    const { eventTarget, eventName, eventOptions } = binding;
    const eventListenerMap = this.fetchEventListenerMapForEventTarget(eventTarget);
    const cacheKey = this.cacheKey(eventName, eventOptions);
    eventListenerMap.delete(cacheKey);
    if (eventListenerMap.size == 0)
      this.eventListenerMaps.delete(eventTarget);
  }
  fetchEventListenerForBinding(binding) {
    const { eventTarget, eventName, eventOptions } = binding;
    return this.fetchEventListener(eventTarget, eventName, eventOptions);
  }
  fetchEventListener(eventTarget, eventName, eventOptions) {
    const eventListenerMap = this.fetchEventListenerMapForEventTarget(eventTarget);
    const cacheKey = this.cacheKey(eventName, eventOptions);
    let eventListener = eventListenerMap.get(cacheKey);
    if (!eventListener) {
      eventListener = this.createEventListener(eventTarget, eventName, eventOptions);
      eventListenerMap.set(cacheKey, eventListener);
    }
    return eventListener;
  }
  createEventListener(eventTarget, eventName, eventOptions) {
    const eventListener = new EventListener(eventTarget, eventName, eventOptions);
    if (this.started) {
      eventListener.connect();
    }
    return eventListener;
  }
  fetchEventListenerMapForEventTarget(eventTarget) {
    let eventListenerMap = this.eventListenerMaps.get(eventTarget);
    if (!eventListenerMap) {
      eventListenerMap = /* @__PURE__ */ new Map();
      this.eventListenerMaps.set(eventTarget, eventListenerMap);
    }
    return eventListenerMap;
  }
  cacheKey(eventName, eventOptions) {
    const parts = [eventName];
    Object.keys(eventOptions).sort().forEach((key) => {
      parts.push(`${eventOptions[key] ? "" : "!"}${key}`);
    });
    return parts.join(":");
  }
};
var defaultActionDescriptorFilters = {
  stop({ event, value }) {
    if (value)
      event.stopPropagation();
    return true;
  },
  prevent({ event, value }) {
    if (value)
      event.preventDefault();
    return true;
  },
  self({ event, value, element }) {
    if (value) {
      return element === event.target;
    } else {
      return true;
    }
  }
};
var descriptorPattern = /^(?:(?:([^.]+?)\+)?(.+?)(?:\.(.+?))?(?:@(window|document))?->)?(.+?)(?:#([^:]+?))(?::(.+))?$/;
function parseActionDescriptorString(descriptorString) {
  const source = descriptorString.trim();
  const matches = source.match(descriptorPattern) || [];
  let eventName = matches[2];
  let keyFilter = matches[3];
  if (keyFilter && !["keydown", "keyup", "keypress"].includes(eventName)) {
    eventName += `.${keyFilter}`;
    keyFilter = "";
  }
  return {
    eventTarget: parseEventTarget(matches[4]),
    eventName,
    eventOptions: matches[7] ? parseEventOptions(matches[7]) : {},
    identifier: matches[5],
    methodName: matches[6],
    keyFilter: matches[1] || keyFilter
  };
}
function parseEventTarget(eventTargetName) {
  if (eventTargetName == "window") {
    return window;
  } else if (eventTargetName == "document") {
    return document;
  }
}
function parseEventOptions(eventOptions) {
  return eventOptions.split(":").reduce((options, token) => Object.assign(options, { [token.replace(/^!/, "")]: !/^!/.test(token) }), {});
}
function stringifyEventTarget(eventTarget) {
  if (eventTarget == window) {
    return "window";
  } else if (eventTarget == document) {
    return "document";
  }
}
function camelize(value) {
  return value.replace(/(?:[_-])([a-z0-9])/g, (_, char) => char.toUpperCase());
}
function namespaceCamelize(value) {
  return camelize(value.replace(/--/g, "-").replace(/__/g, "_"));
}
function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
function dasherize(value) {
  return value.replace(/([A-Z])/g, (_, char) => `-${char.toLowerCase()}`);
}
function tokenize(value) {
  return value.match(/[^\s]+/g) || [];
}
function isSomething(object) {
  return object !== null && object !== void 0;
}
function hasProperty(object, property) {
  return Object.prototype.hasOwnProperty.call(object, property);
}
var allModifiers = ["meta", "ctrl", "alt", "shift"];
var Action = class {
  constructor(element, index, descriptor, schema) {
    this.element = element;
    this.index = index;
    this.eventTarget = descriptor.eventTarget || element;
    this.eventName = descriptor.eventName || getDefaultEventNameForElement(element) || error("missing event name");
    this.eventOptions = descriptor.eventOptions || {};
    this.identifier = descriptor.identifier || error("missing identifier");
    this.methodName = descriptor.methodName || error("missing method name");
    this.keyFilter = descriptor.keyFilter || "";
    this.schema = schema;
  }
  static forToken(token, schema) {
    return new this(token.element, token.index, parseActionDescriptorString(token.content), schema);
  }
  toString() {
    const eventFilter = this.keyFilter ? `.${this.keyFilter}` : "";
    const eventTarget = this.eventTargetName ? `@${this.eventTargetName}` : "";
    return `${this.eventName}${eventFilter}${eventTarget}->${this.identifier}#${this.methodName}`;
  }
  shouldIgnoreKeyboardEvent(event) {
    if (!this.keyFilter) {
      return false;
    }
    const filters = this.keyFilter.split("+");
    if (this.keyFilterDissatisfied(event, filters)) {
      return true;
    }
    const standardFilter = filters.filter((key) => !allModifiers.includes(key))[0];
    if (!standardFilter) {
      return false;
    }
    if (!hasProperty(this.keyMappings, standardFilter)) {
      error(`contains unknown key filter: ${this.keyFilter}`);
    }
    return this.keyMappings[standardFilter].toLowerCase() !== event.key.toLowerCase();
  }
  shouldIgnoreMouseEvent(event) {
    if (!this.keyFilter) {
      return false;
    }
    const filters = [this.keyFilter];
    if (this.keyFilterDissatisfied(event, filters)) {
      return true;
    }
    return false;
  }
  get params() {
    const params = {};
    const pattern = new RegExp(`^data-${this.identifier}-(.+)-param$`, "i");
    for (const { name, value } of Array.from(this.element.attributes)) {
      const match = name.match(pattern);
      const key = match && match[1];
      if (key) {
        params[camelize(key)] = typecast(value);
      }
    }
    return params;
  }
  get eventTargetName() {
    return stringifyEventTarget(this.eventTarget);
  }
  get keyMappings() {
    return this.schema.keyMappings;
  }
  keyFilterDissatisfied(event, filters) {
    const [meta, ctrl, alt, shift] = allModifiers.map((modifier) => filters.includes(modifier));
    return event.metaKey !== meta || event.ctrlKey !== ctrl || event.altKey !== alt || event.shiftKey !== shift;
  }
};
var defaultEventNames = {
  a: () => "click",
  button: () => "click",
  form: () => "submit",
  details: () => "toggle",
  input: (e) => e.getAttribute("type") == "submit" ? "click" : "input",
  select: () => "change",
  textarea: () => "input"
};
function getDefaultEventNameForElement(element) {
  const tagName = element.tagName.toLowerCase();
  if (tagName in defaultEventNames) {
    return defaultEventNames[tagName](element);
  }
}
function error(message) {
  throw new Error(message);
}
function typecast(value) {
  try {
    return JSON.parse(value);
  } catch (o_O) {
    return value;
  }
}
var Binding = class {
  constructor(context, action) {
    this.context = context;
    this.action = action;
  }
  get index() {
    return this.action.index;
  }
  get eventTarget() {
    return this.action.eventTarget;
  }
  get eventOptions() {
    return this.action.eventOptions;
  }
  get identifier() {
    return this.context.identifier;
  }
  handleEvent(event) {
    const actionEvent = this.prepareActionEvent(event);
    if (this.willBeInvokedByEvent(event) && this.applyEventModifiers(actionEvent)) {
      this.invokeWithEvent(actionEvent);
    }
  }
  get eventName() {
    return this.action.eventName;
  }
  get method() {
    const method = this.controller[this.methodName];
    if (typeof method == "function") {
      return method;
    }
    throw new Error(`Action "${this.action}" references undefined method "${this.methodName}"`);
  }
  applyEventModifiers(event) {
    const { element } = this.action;
    const { actionDescriptorFilters } = this.context.application;
    const { controller } = this.context;
    let passes = true;
    for (const [name, value] of Object.entries(this.eventOptions)) {
      if (name in actionDescriptorFilters) {
        const filter = actionDescriptorFilters[name];
        passes = passes && filter({ name, value, event, element, controller });
      } else {
        continue;
      }
    }
    return passes;
  }
  prepareActionEvent(event) {
    return Object.assign(event, { params: this.action.params });
  }
  invokeWithEvent(event) {
    const { target, currentTarget } = event;
    try {
      this.method.call(this.controller, event);
      this.context.logDebugActivity(this.methodName, { event, target, currentTarget, action: this.methodName });
    } catch (error2) {
      const { identifier, controller, element, index } = this;
      const detail = { identifier, controller, element, index, event };
      this.context.handleError(error2, `invoking action "${this.action}"`, detail);
    }
  }
  willBeInvokedByEvent(event) {
    const eventTarget = event.target;
    if (event instanceof KeyboardEvent && this.action.shouldIgnoreKeyboardEvent(event)) {
      return false;
    }
    if (event instanceof MouseEvent && this.action.shouldIgnoreMouseEvent(event)) {
      return false;
    }
    if (this.element === eventTarget) {
      return true;
    } else if (eventTarget instanceof Element && this.element.contains(eventTarget)) {
      return this.scope.containsElement(eventTarget);
    } else {
      return this.scope.containsElement(this.action.element);
    }
  }
  get controller() {
    return this.context.controller;
  }
  get methodName() {
    return this.action.methodName;
  }
  get element() {
    return this.scope.element;
  }
  get scope() {
    return this.context.scope;
  }
};
var ElementObserver = class {
  constructor(element, delegate) {
    this.mutationObserverInit = { attributes: true, childList: true, subtree: true };
    this.element = element;
    this.started = false;
    this.delegate = delegate;
    this.elements = /* @__PURE__ */ new Set();
    this.mutationObserver = new MutationObserver((mutations) => this.processMutations(mutations));
  }
  start() {
    if (!this.started) {
      this.started = true;
      this.mutationObserver.observe(this.element, this.mutationObserverInit);
      this.refresh();
    }
  }
  pause(callback) {
    if (this.started) {
      this.mutationObserver.disconnect();
      this.started = false;
    }
    callback();
    if (!this.started) {
      this.mutationObserver.observe(this.element, this.mutationObserverInit);
      this.started = true;
    }
  }
  stop() {
    if (this.started) {
      this.mutationObserver.takeRecords();
      this.mutationObserver.disconnect();
      this.started = false;
    }
  }
  refresh() {
    if (this.started) {
      const matches = new Set(this.matchElementsInTree());
      for (const element of Array.from(this.elements)) {
        if (!matches.has(element)) {
          this.removeElement(element);
        }
      }
      for (const element of Array.from(matches)) {
        this.addElement(element);
      }
    }
  }
  processMutations(mutations) {
    if (this.started) {
      for (const mutation of mutations) {
        this.processMutation(mutation);
      }
    }
  }
  processMutation(mutation) {
    if (mutation.type == "attributes") {
      this.processAttributeChange(mutation.target, mutation.attributeName);
    } else if (mutation.type == "childList") {
      this.processRemovedNodes(mutation.removedNodes);
      this.processAddedNodes(mutation.addedNodes);
    }
  }
  processAttributeChange(element, attributeName) {
    if (this.elements.has(element)) {
      if (this.delegate.elementAttributeChanged && this.matchElement(element)) {
        this.delegate.elementAttributeChanged(element, attributeName);
      } else {
        this.removeElement(element);
      }
    } else if (this.matchElement(element)) {
      this.addElement(element);
    }
  }
  processRemovedNodes(nodes) {
    for (const node of Array.from(nodes)) {
      const element = this.elementFromNode(node);
      if (element) {
        this.processTree(element, this.removeElement);
      }
    }
  }
  processAddedNodes(nodes) {
    for (const node of Array.from(nodes)) {
      const element = this.elementFromNode(node);
      if (element && this.elementIsActive(element)) {
        this.processTree(element, this.addElement);
      }
    }
  }
  matchElement(element) {
    return this.delegate.matchElement(element);
  }
  matchElementsInTree(tree = this.element) {
    return this.delegate.matchElementsInTree(tree);
  }
  processTree(tree, processor) {
    for (const element of this.matchElementsInTree(tree)) {
      processor.call(this, element);
    }
  }
  elementFromNode(node) {
    if (node.nodeType == Node.ELEMENT_NODE) {
      return node;
    }
  }
  elementIsActive(element) {
    if (element.isConnected != this.element.isConnected) {
      return false;
    } else {
      return this.element.contains(element);
    }
  }
  addElement(element) {
    if (!this.elements.has(element)) {
      if (this.elementIsActive(element)) {
        this.elements.add(element);
        if (this.delegate.elementMatched) {
          this.delegate.elementMatched(element);
        }
      }
    }
  }
  removeElement(element) {
    if (this.elements.has(element)) {
      this.elements.delete(element);
      if (this.delegate.elementUnmatched) {
        this.delegate.elementUnmatched(element);
      }
    }
  }
};
var AttributeObserver = class {
  constructor(element, attributeName, delegate) {
    this.attributeName = attributeName;
    this.delegate = delegate;
    this.elementObserver = new ElementObserver(element, this);
  }
  get element() {
    return this.elementObserver.element;
  }
  get selector() {
    return `[${this.attributeName}]`;
  }
  start() {
    this.elementObserver.start();
  }
  pause(callback) {
    this.elementObserver.pause(callback);
  }
  stop() {
    this.elementObserver.stop();
  }
  refresh() {
    this.elementObserver.refresh();
  }
  get started() {
    return this.elementObserver.started;
  }
  matchElement(element) {
    return element.hasAttribute(this.attributeName);
  }
  matchElementsInTree(tree) {
    const match = this.matchElement(tree) ? [tree] : [];
    const matches = Array.from(tree.querySelectorAll(this.selector));
    return match.concat(matches);
  }
  elementMatched(element) {
    if (this.delegate.elementMatchedAttribute) {
      this.delegate.elementMatchedAttribute(element, this.attributeName);
    }
  }
  elementUnmatched(element) {
    if (this.delegate.elementUnmatchedAttribute) {
      this.delegate.elementUnmatchedAttribute(element, this.attributeName);
    }
  }
  elementAttributeChanged(element, attributeName) {
    if (this.delegate.elementAttributeValueChanged && this.attributeName == attributeName) {
      this.delegate.elementAttributeValueChanged(element, attributeName);
    }
  }
};
function add(map, key, value) {
  fetch2(map, key).add(value);
}
function del(map, key, value) {
  fetch2(map, key).delete(value);
  prune(map, key);
}
function fetch2(map, key) {
  let values = map.get(key);
  if (!values) {
    values = /* @__PURE__ */ new Set();
    map.set(key, values);
  }
  return values;
}
function prune(map, key) {
  const values = map.get(key);
  if (values != null && values.size == 0) {
    map.delete(key);
  }
}
var Multimap = class {
  constructor() {
    this.valuesByKey = /* @__PURE__ */ new Map();
  }
  get keys() {
    return Array.from(this.valuesByKey.keys());
  }
  get values() {
    const sets = Array.from(this.valuesByKey.values());
    return sets.reduce((values, set) => values.concat(Array.from(set)), []);
  }
  get size() {
    const sets = Array.from(this.valuesByKey.values());
    return sets.reduce((size, set) => size + set.size, 0);
  }
  add(key, value) {
    add(this.valuesByKey, key, value);
  }
  delete(key, value) {
    del(this.valuesByKey, key, value);
  }
  has(key, value) {
    const values = this.valuesByKey.get(key);
    return values != null && values.has(value);
  }
  hasKey(key) {
    return this.valuesByKey.has(key);
  }
  hasValue(value) {
    const sets = Array.from(this.valuesByKey.values());
    return sets.some((set) => set.has(value));
  }
  getValuesForKey(key) {
    const values = this.valuesByKey.get(key);
    return values ? Array.from(values) : [];
  }
  getKeysForValue(value) {
    return Array.from(this.valuesByKey).filter(([_key, values]) => values.has(value)).map(([key, _values]) => key);
  }
};
var SelectorObserver = class {
  constructor(element, selector, delegate, details) {
    this._selector = selector;
    this.details = details;
    this.elementObserver = new ElementObserver(element, this);
    this.delegate = delegate;
    this.matchesByElement = new Multimap();
  }
  get started() {
    return this.elementObserver.started;
  }
  get selector() {
    return this._selector;
  }
  set selector(selector) {
    this._selector = selector;
    this.refresh();
  }
  start() {
    this.elementObserver.start();
  }
  pause(callback) {
    this.elementObserver.pause(callback);
  }
  stop() {
    this.elementObserver.stop();
  }
  refresh() {
    this.elementObserver.refresh();
  }
  get element() {
    return this.elementObserver.element;
  }
  matchElement(element) {
    const { selector } = this;
    if (selector) {
      const matches = element.matches(selector);
      if (this.delegate.selectorMatchElement) {
        return matches && this.delegate.selectorMatchElement(element, this.details);
      }
      return matches;
    } else {
      return false;
    }
  }
  matchElementsInTree(tree) {
    const { selector } = this;
    if (selector) {
      const match = this.matchElement(tree) ? [tree] : [];
      const matches = Array.from(tree.querySelectorAll(selector)).filter((match2) => this.matchElement(match2));
      return match.concat(matches);
    } else {
      return [];
    }
  }
  elementMatched(element) {
    const { selector } = this;
    if (selector) {
      this.selectorMatched(element, selector);
    }
  }
  elementUnmatched(element) {
    const selectors = this.matchesByElement.getKeysForValue(element);
    for (const selector of selectors) {
      this.selectorUnmatched(element, selector);
    }
  }
  elementAttributeChanged(element, _attributeName) {
    const { selector } = this;
    if (selector) {
      const matches = this.matchElement(element);
      const matchedBefore = this.matchesByElement.has(selector, element);
      if (matches && !matchedBefore) {
        this.selectorMatched(element, selector);
      } else if (!matches && matchedBefore) {
        this.selectorUnmatched(element, selector);
      }
    }
  }
  selectorMatched(element, selector) {
    this.delegate.selectorMatched(element, selector, this.details);
    this.matchesByElement.add(selector, element);
  }
  selectorUnmatched(element, selector) {
    this.delegate.selectorUnmatched(element, selector, this.details);
    this.matchesByElement.delete(selector, element);
  }
};
var StringMapObserver = class {
  constructor(element, delegate) {
    this.element = element;
    this.delegate = delegate;
    this.started = false;
    this.stringMap = /* @__PURE__ */ new Map();
    this.mutationObserver = new MutationObserver((mutations) => this.processMutations(mutations));
  }
  start() {
    if (!this.started) {
      this.started = true;
      this.mutationObserver.observe(this.element, { attributes: true, attributeOldValue: true });
      this.refresh();
    }
  }
  stop() {
    if (this.started) {
      this.mutationObserver.takeRecords();
      this.mutationObserver.disconnect();
      this.started = false;
    }
  }
  refresh() {
    if (this.started) {
      for (const attributeName of this.knownAttributeNames) {
        this.refreshAttribute(attributeName, null);
      }
    }
  }
  processMutations(mutations) {
    if (this.started) {
      for (const mutation of mutations) {
        this.processMutation(mutation);
      }
    }
  }
  processMutation(mutation) {
    const attributeName = mutation.attributeName;
    if (attributeName) {
      this.refreshAttribute(attributeName, mutation.oldValue);
    }
  }
  refreshAttribute(attributeName, oldValue) {
    const key = this.delegate.getStringMapKeyForAttribute(attributeName);
    if (key != null) {
      if (!this.stringMap.has(attributeName)) {
        this.stringMapKeyAdded(key, attributeName);
      }
      const value = this.element.getAttribute(attributeName);
      if (this.stringMap.get(attributeName) != value) {
        this.stringMapValueChanged(value, key, oldValue);
      }
      if (value == null) {
        const oldValue2 = this.stringMap.get(attributeName);
        this.stringMap.delete(attributeName);
        if (oldValue2)
          this.stringMapKeyRemoved(key, attributeName, oldValue2);
      } else {
        this.stringMap.set(attributeName, value);
      }
    }
  }
  stringMapKeyAdded(key, attributeName) {
    if (this.delegate.stringMapKeyAdded) {
      this.delegate.stringMapKeyAdded(key, attributeName);
    }
  }
  stringMapValueChanged(value, key, oldValue) {
    if (this.delegate.stringMapValueChanged) {
      this.delegate.stringMapValueChanged(value, key, oldValue);
    }
  }
  stringMapKeyRemoved(key, attributeName, oldValue) {
    if (this.delegate.stringMapKeyRemoved) {
      this.delegate.stringMapKeyRemoved(key, attributeName, oldValue);
    }
  }
  get knownAttributeNames() {
    return Array.from(new Set(this.currentAttributeNames.concat(this.recordedAttributeNames)));
  }
  get currentAttributeNames() {
    return Array.from(this.element.attributes).map((attribute) => attribute.name);
  }
  get recordedAttributeNames() {
    return Array.from(this.stringMap.keys());
  }
};
var TokenListObserver = class {
  constructor(element, attributeName, delegate) {
    this.attributeObserver = new AttributeObserver(element, attributeName, this);
    this.delegate = delegate;
    this.tokensByElement = new Multimap();
  }
  get started() {
    return this.attributeObserver.started;
  }
  start() {
    this.attributeObserver.start();
  }
  pause(callback) {
    this.attributeObserver.pause(callback);
  }
  stop() {
    this.attributeObserver.stop();
  }
  refresh() {
    this.attributeObserver.refresh();
  }
  get element() {
    return this.attributeObserver.element;
  }
  get attributeName() {
    return this.attributeObserver.attributeName;
  }
  elementMatchedAttribute(element) {
    this.tokensMatched(this.readTokensForElement(element));
  }
  elementAttributeValueChanged(element) {
    const [unmatchedTokens, matchedTokens] = this.refreshTokensForElement(element);
    this.tokensUnmatched(unmatchedTokens);
    this.tokensMatched(matchedTokens);
  }
  elementUnmatchedAttribute(element) {
    this.tokensUnmatched(this.tokensByElement.getValuesForKey(element));
  }
  tokensMatched(tokens) {
    tokens.forEach((token) => this.tokenMatched(token));
  }
  tokensUnmatched(tokens) {
    tokens.forEach((token) => this.tokenUnmatched(token));
  }
  tokenMatched(token) {
    this.delegate.tokenMatched(token);
    this.tokensByElement.add(token.element, token);
  }
  tokenUnmatched(token) {
    this.delegate.tokenUnmatched(token);
    this.tokensByElement.delete(token.element, token);
  }
  refreshTokensForElement(element) {
    const previousTokens = this.tokensByElement.getValuesForKey(element);
    const currentTokens = this.readTokensForElement(element);
    const firstDifferingIndex = zip(previousTokens, currentTokens).findIndex(([previousToken, currentToken]) => !tokensAreEqual(previousToken, currentToken));
    if (firstDifferingIndex == -1) {
      return [[], []];
    } else {
      return [previousTokens.slice(firstDifferingIndex), currentTokens.slice(firstDifferingIndex)];
    }
  }
  readTokensForElement(element) {
    const attributeName = this.attributeName;
    const tokenString = element.getAttribute(attributeName) || "";
    return parseTokenString(tokenString, element, attributeName);
  }
};
function parseTokenString(tokenString, element, attributeName) {
  return tokenString.trim().split(/\s+/).filter((content) => content.length).map((content, index) => ({ element, attributeName, content, index }));
}
function zip(left, right) {
  const length = Math.max(left.length, right.length);
  return Array.from({ length }, (_, index) => [left[index], right[index]]);
}
function tokensAreEqual(left, right) {
  return left && right && left.index == right.index && left.content == right.content;
}
var ValueListObserver = class {
  constructor(element, attributeName, delegate) {
    this.tokenListObserver = new TokenListObserver(element, attributeName, this);
    this.delegate = delegate;
    this.parseResultsByToken = /* @__PURE__ */ new WeakMap();
    this.valuesByTokenByElement = /* @__PURE__ */ new WeakMap();
  }
  get started() {
    return this.tokenListObserver.started;
  }
  start() {
    this.tokenListObserver.start();
  }
  stop() {
    this.tokenListObserver.stop();
  }
  refresh() {
    this.tokenListObserver.refresh();
  }
  get element() {
    return this.tokenListObserver.element;
  }
  get attributeName() {
    return this.tokenListObserver.attributeName;
  }
  tokenMatched(token) {
    const { element } = token;
    const { value } = this.fetchParseResultForToken(token);
    if (value) {
      this.fetchValuesByTokenForElement(element).set(token, value);
      this.delegate.elementMatchedValue(element, value);
    }
  }
  tokenUnmatched(token) {
    const { element } = token;
    const { value } = this.fetchParseResultForToken(token);
    if (value) {
      this.fetchValuesByTokenForElement(element).delete(token);
      this.delegate.elementUnmatchedValue(element, value);
    }
  }
  fetchParseResultForToken(token) {
    let parseResult = this.parseResultsByToken.get(token);
    if (!parseResult) {
      parseResult = this.parseToken(token);
      this.parseResultsByToken.set(token, parseResult);
    }
    return parseResult;
  }
  fetchValuesByTokenForElement(element) {
    let valuesByToken = this.valuesByTokenByElement.get(element);
    if (!valuesByToken) {
      valuesByToken = /* @__PURE__ */ new Map();
      this.valuesByTokenByElement.set(element, valuesByToken);
    }
    return valuesByToken;
  }
  parseToken(token) {
    try {
      const value = this.delegate.parseValueForToken(token);
      return { value };
    } catch (error2) {
      return { error: error2 };
    }
  }
};
var BindingObserver = class {
  constructor(context, delegate) {
    this.context = context;
    this.delegate = delegate;
    this.bindingsByAction = /* @__PURE__ */ new Map();
  }
  start() {
    if (!this.valueListObserver) {
      this.valueListObserver = new ValueListObserver(this.element, this.actionAttribute, this);
      this.valueListObserver.start();
    }
  }
  stop() {
    if (this.valueListObserver) {
      this.valueListObserver.stop();
      delete this.valueListObserver;
      this.disconnectAllActions();
    }
  }
  get element() {
    return this.context.element;
  }
  get identifier() {
    return this.context.identifier;
  }
  get actionAttribute() {
    return this.schema.actionAttribute;
  }
  get schema() {
    return this.context.schema;
  }
  get bindings() {
    return Array.from(this.bindingsByAction.values());
  }
  connectAction(action) {
    const binding = new Binding(this.context, action);
    this.bindingsByAction.set(action, binding);
    this.delegate.bindingConnected(binding);
  }
  disconnectAction(action) {
    const binding = this.bindingsByAction.get(action);
    if (binding) {
      this.bindingsByAction.delete(action);
      this.delegate.bindingDisconnected(binding);
    }
  }
  disconnectAllActions() {
    this.bindings.forEach((binding) => this.delegate.bindingDisconnected(binding, true));
    this.bindingsByAction.clear();
  }
  parseValueForToken(token) {
    const action = Action.forToken(token, this.schema);
    if (action.identifier == this.identifier) {
      return action;
    }
  }
  elementMatchedValue(element, action) {
    this.connectAction(action);
  }
  elementUnmatchedValue(element, action) {
    this.disconnectAction(action);
  }
};
var ValueObserver = class {
  constructor(context, receiver) {
    this.context = context;
    this.receiver = receiver;
    this.stringMapObserver = new StringMapObserver(this.element, this);
    this.valueDescriptorMap = this.controller.valueDescriptorMap;
  }
  start() {
    this.stringMapObserver.start();
    this.invokeChangedCallbacksForDefaultValues();
  }
  stop() {
    this.stringMapObserver.stop();
  }
  get element() {
    return this.context.element;
  }
  get controller() {
    return this.context.controller;
  }
  getStringMapKeyForAttribute(attributeName) {
    if (attributeName in this.valueDescriptorMap) {
      return this.valueDescriptorMap[attributeName].name;
    }
  }
  stringMapKeyAdded(key, attributeName) {
    const descriptor = this.valueDescriptorMap[attributeName];
    if (!this.hasValue(key)) {
      this.invokeChangedCallback(key, descriptor.writer(this.receiver[key]), descriptor.writer(descriptor.defaultValue));
    }
  }
  stringMapValueChanged(value, name, oldValue) {
    const descriptor = this.valueDescriptorNameMap[name];
    if (value === null)
      return;
    if (oldValue === null) {
      oldValue = descriptor.writer(descriptor.defaultValue);
    }
    this.invokeChangedCallback(name, value, oldValue);
  }
  stringMapKeyRemoved(key, attributeName, oldValue) {
    const descriptor = this.valueDescriptorNameMap[key];
    if (this.hasValue(key)) {
      this.invokeChangedCallback(key, descriptor.writer(this.receiver[key]), oldValue);
    } else {
      this.invokeChangedCallback(key, descriptor.writer(descriptor.defaultValue), oldValue);
    }
  }
  invokeChangedCallbacksForDefaultValues() {
    for (const { key, name, defaultValue, writer } of this.valueDescriptors) {
      if (defaultValue != void 0 && !this.controller.data.has(key)) {
        this.invokeChangedCallback(name, writer(defaultValue), void 0);
      }
    }
  }
  invokeChangedCallback(name, rawValue, rawOldValue) {
    const changedMethodName = `${name}Changed`;
    const changedMethod = this.receiver[changedMethodName];
    if (typeof changedMethod == "function") {
      const descriptor = this.valueDescriptorNameMap[name];
      try {
        const value = descriptor.reader(rawValue);
        let oldValue = rawOldValue;
        if (rawOldValue) {
          oldValue = descriptor.reader(rawOldValue);
        }
        changedMethod.call(this.receiver, value, oldValue);
      } catch (error2) {
        if (error2 instanceof TypeError) {
          error2.message = `Stimulus Value "${this.context.identifier}.${descriptor.name}" - ${error2.message}`;
        }
        throw error2;
      }
    }
  }
  get valueDescriptors() {
    const { valueDescriptorMap } = this;
    return Object.keys(valueDescriptorMap).map((key) => valueDescriptorMap[key]);
  }
  get valueDescriptorNameMap() {
    const descriptors = {};
    Object.keys(this.valueDescriptorMap).forEach((key) => {
      const descriptor = this.valueDescriptorMap[key];
      descriptors[descriptor.name] = descriptor;
    });
    return descriptors;
  }
  hasValue(attributeName) {
    const descriptor = this.valueDescriptorNameMap[attributeName];
    const hasMethodName = `has${capitalize(descriptor.name)}`;
    return this.receiver[hasMethodName];
  }
};
var TargetObserver = class {
  constructor(context, delegate) {
    this.context = context;
    this.delegate = delegate;
    this.targetsByName = new Multimap();
  }
  start() {
    if (!this.tokenListObserver) {
      this.tokenListObserver = new TokenListObserver(this.element, this.attributeName, this);
      this.tokenListObserver.start();
    }
  }
  stop() {
    if (this.tokenListObserver) {
      this.disconnectAllTargets();
      this.tokenListObserver.stop();
      delete this.tokenListObserver;
    }
  }
  tokenMatched({ element, content: name }) {
    if (this.scope.containsElement(element)) {
      this.connectTarget(element, name);
    }
  }
  tokenUnmatched({ element, content: name }) {
    this.disconnectTarget(element, name);
  }
  connectTarget(element, name) {
    var _a;
    if (!this.targetsByName.has(name, element)) {
      this.targetsByName.add(name, element);
      (_a = this.tokenListObserver) === null || _a === void 0 ? void 0 : _a.pause(() => this.delegate.targetConnected(element, name));
    }
  }
  disconnectTarget(element, name) {
    var _a;
    if (this.targetsByName.has(name, element)) {
      this.targetsByName.delete(name, element);
      (_a = this.tokenListObserver) === null || _a === void 0 ? void 0 : _a.pause(() => this.delegate.targetDisconnected(element, name));
    }
  }
  disconnectAllTargets() {
    for (const name of this.targetsByName.keys) {
      for (const element of this.targetsByName.getValuesForKey(name)) {
        this.disconnectTarget(element, name);
      }
    }
  }
  get attributeName() {
    return `data-${this.context.identifier}-target`;
  }
  get element() {
    return this.context.element;
  }
  get scope() {
    return this.context.scope;
  }
};
function readInheritableStaticArrayValues(constructor, propertyName) {
  const ancestors = getAncestorsForConstructor(constructor);
  return Array.from(ancestors.reduce((values, constructor2) => {
    getOwnStaticArrayValues(constructor2, propertyName).forEach((name) => values.add(name));
    return values;
  }, /* @__PURE__ */ new Set()));
}
function readInheritableStaticObjectPairs(constructor, propertyName) {
  const ancestors = getAncestorsForConstructor(constructor);
  return ancestors.reduce((pairs, constructor2) => {
    pairs.push(...getOwnStaticObjectPairs(constructor2, propertyName));
    return pairs;
  }, []);
}
function getAncestorsForConstructor(constructor) {
  const ancestors = [];
  while (constructor) {
    ancestors.push(constructor);
    constructor = Object.getPrototypeOf(constructor);
  }
  return ancestors.reverse();
}
function getOwnStaticArrayValues(constructor, propertyName) {
  const definition = constructor[propertyName];
  return Array.isArray(definition) ? definition : [];
}
function getOwnStaticObjectPairs(constructor, propertyName) {
  const definition = constructor[propertyName];
  return definition ? Object.keys(definition).map((key) => [key, definition[key]]) : [];
}
var OutletObserver = class {
  constructor(context, delegate) {
    this.started = false;
    this.context = context;
    this.delegate = delegate;
    this.outletsByName = new Multimap();
    this.outletElementsByName = new Multimap();
    this.selectorObserverMap = /* @__PURE__ */ new Map();
    this.attributeObserverMap = /* @__PURE__ */ new Map();
  }
  start() {
    if (!this.started) {
      this.outletDefinitions.forEach((outletName) => {
        this.setupSelectorObserverForOutlet(outletName);
        this.setupAttributeObserverForOutlet(outletName);
      });
      this.started = true;
      this.dependentContexts.forEach((context) => context.refresh());
    }
  }
  refresh() {
    this.selectorObserverMap.forEach((observer) => observer.refresh());
    this.attributeObserverMap.forEach((observer) => observer.refresh());
  }
  stop() {
    if (this.started) {
      this.started = false;
      this.disconnectAllOutlets();
      this.stopSelectorObservers();
      this.stopAttributeObservers();
    }
  }
  stopSelectorObservers() {
    if (this.selectorObserverMap.size > 0) {
      this.selectorObserverMap.forEach((observer) => observer.stop());
      this.selectorObserverMap.clear();
    }
  }
  stopAttributeObservers() {
    if (this.attributeObserverMap.size > 0) {
      this.attributeObserverMap.forEach((observer) => observer.stop());
      this.attributeObserverMap.clear();
    }
  }
  selectorMatched(element, _selector, { outletName }) {
    const outlet = this.getOutlet(element, outletName);
    if (outlet) {
      this.connectOutlet(outlet, element, outletName);
    }
  }
  selectorUnmatched(element, _selector, { outletName }) {
    const outlet = this.getOutletFromMap(element, outletName);
    if (outlet) {
      this.disconnectOutlet(outlet, element, outletName);
    }
  }
  selectorMatchElement(element, { outletName }) {
    const selector = this.selector(outletName);
    const hasOutlet = this.hasOutlet(element, outletName);
    const hasOutletController = element.matches(`[${this.schema.controllerAttribute}~=${outletName}]`);
    if (selector) {
      return hasOutlet && hasOutletController && element.matches(selector);
    } else {
      return false;
    }
  }
  elementMatchedAttribute(_element, attributeName) {
    const outletName = this.getOutletNameFromOutletAttributeName(attributeName);
    if (outletName) {
      this.updateSelectorObserverForOutlet(outletName);
    }
  }
  elementAttributeValueChanged(_element, attributeName) {
    const outletName = this.getOutletNameFromOutletAttributeName(attributeName);
    if (outletName) {
      this.updateSelectorObserverForOutlet(outletName);
    }
  }
  elementUnmatchedAttribute(_element, attributeName) {
    const outletName = this.getOutletNameFromOutletAttributeName(attributeName);
    if (outletName) {
      this.updateSelectorObserverForOutlet(outletName);
    }
  }
  connectOutlet(outlet, element, outletName) {
    var _a;
    if (!this.outletElementsByName.has(outletName, element)) {
      this.outletsByName.add(outletName, outlet);
      this.outletElementsByName.add(outletName, element);
      (_a = this.selectorObserverMap.get(outletName)) === null || _a === void 0 ? void 0 : _a.pause(() => this.delegate.outletConnected(outlet, element, outletName));
    }
  }
  disconnectOutlet(outlet, element, outletName) {
    var _a;
    if (this.outletElementsByName.has(outletName, element)) {
      this.outletsByName.delete(outletName, outlet);
      this.outletElementsByName.delete(outletName, element);
      (_a = this.selectorObserverMap.get(outletName)) === null || _a === void 0 ? void 0 : _a.pause(() => this.delegate.outletDisconnected(outlet, element, outletName));
    }
  }
  disconnectAllOutlets() {
    for (const outletName of this.outletElementsByName.keys) {
      for (const element of this.outletElementsByName.getValuesForKey(outletName)) {
        for (const outlet of this.outletsByName.getValuesForKey(outletName)) {
          this.disconnectOutlet(outlet, element, outletName);
        }
      }
    }
  }
  updateSelectorObserverForOutlet(outletName) {
    const observer = this.selectorObserverMap.get(outletName);
    if (observer) {
      observer.selector = this.selector(outletName);
    }
  }
  setupSelectorObserverForOutlet(outletName) {
    const selector = this.selector(outletName);
    const selectorObserver = new SelectorObserver(document.body, selector, this, { outletName });
    this.selectorObserverMap.set(outletName, selectorObserver);
    selectorObserver.start();
  }
  setupAttributeObserverForOutlet(outletName) {
    const attributeName = this.attributeNameForOutletName(outletName);
    const attributeObserver = new AttributeObserver(this.scope.element, attributeName, this);
    this.attributeObserverMap.set(outletName, attributeObserver);
    attributeObserver.start();
  }
  selector(outletName) {
    return this.scope.outlets.getSelectorForOutletName(outletName);
  }
  attributeNameForOutletName(outletName) {
    return this.scope.schema.outletAttributeForScope(this.identifier, outletName);
  }
  getOutletNameFromOutletAttributeName(attributeName) {
    return this.outletDefinitions.find((outletName) => this.attributeNameForOutletName(outletName) === attributeName);
  }
  get outletDependencies() {
    const dependencies = new Multimap();
    this.router.modules.forEach((module) => {
      const constructor = module.definition.controllerConstructor;
      const outlets = readInheritableStaticArrayValues(constructor, "outlets");
      outlets.forEach((outlet) => dependencies.add(outlet, module.identifier));
    });
    return dependencies;
  }
  get outletDefinitions() {
    return this.outletDependencies.getKeysForValue(this.identifier);
  }
  get dependentControllerIdentifiers() {
    return this.outletDependencies.getValuesForKey(this.identifier);
  }
  get dependentContexts() {
    const identifiers = this.dependentControllerIdentifiers;
    return this.router.contexts.filter((context) => identifiers.includes(context.identifier));
  }
  hasOutlet(element, outletName) {
    return !!this.getOutlet(element, outletName) || !!this.getOutletFromMap(element, outletName);
  }
  getOutlet(element, outletName) {
    return this.application.getControllerForElementAndIdentifier(element, outletName);
  }
  getOutletFromMap(element, outletName) {
    return this.outletsByName.getValuesForKey(outletName).find((outlet) => outlet.element === element);
  }
  get scope() {
    return this.context.scope;
  }
  get schema() {
    return this.context.schema;
  }
  get identifier() {
    return this.context.identifier;
  }
  get application() {
    return this.context.application;
  }
  get router() {
    return this.application.router;
  }
};
var Context = class {
  constructor(module, scope) {
    this.logDebugActivity = (functionName, detail = {}) => {
      const { identifier, controller, element } = this;
      detail = Object.assign({ identifier, controller, element }, detail);
      this.application.logDebugActivity(this.identifier, functionName, detail);
    };
    this.module = module;
    this.scope = scope;
    this.controller = new module.controllerConstructor(this);
    this.bindingObserver = new BindingObserver(this, this.dispatcher);
    this.valueObserver = new ValueObserver(this, this.controller);
    this.targetObserver = new TargetObserver(this, this);
    this.outletObserver = new OutletObserver(this, this);
    try {
      this.controller.initialize();
      this.logDebugActivity("initialize");
    } catch (error2) {
      this.handleError(error2, "initializing controller");
    }
  }
  connect() {
    this.bindingObserver.start();
    this.valueObserver.start();
    this.targetObserver.start();
    this.outletObserver.start();
    try {
      this.controller.connect();
      this.logDebugActivity("connect");
    } catch (error2) {
      this.handleError(error2, "connecting controller");
    }
  }
  refresh() {
    this.outletObserver.refresh();
  }
  disconnect() {
    try {
      this.controller.disconnect();
      this.logDebugActivity("disconnect");
    } catch (error2) {
      this.handleError(error2, "disconnecting controller");
    }
    this.outletObserver.stop();
    this.targetObserver.stop();
    this.valueObserver.stop();
    this.bindingObserver.stop();
  }
  get application() {
    return this.module.application;
  }
  get identifier() {
    return this.module.identifier;
  }
  get schema() {
    return this.application.schema;
  }
  get dispatcher() {
    return this.application.dispatcher;
  }
  get element() {
    return this.scope.element;
  }
  get parentElement() {
    return this.element.parentElement;
  }
  handleError(error2, message, detail = {}) {
    const { identifier, controller, element } = this;
    detail = Object.assign({ identifier, controller, element }, detail);
    this.application.handleError(error2, `Error ${message}`, detail);
  }
  targetConnected(element, name) {
    this.invokeControllerMethod(`${name}TargetConnected`, element);
  }
  targetDisconnected(element, name) {
    this.invokeControllerMethod(`${name}TargetDisconnected`, element);
  }
  outletConnected(outlet, element, name) {
    this.invokeControllerMethod(`${namespaceCamelize(name)}OutletConnected`, outlet, element);
  }
  outletDisconnected(outlet, element, name) {
    this.invokeControllerMethod(`${namespaceCamelize(name)}OutletDisconnected`, outlet, element);
  }
  invokeControllerMethod(methodName, ...args) {
    const controller = this.controller;
    if (typeof controller[methodName] == "function") {
      controller[methodName](...args);
    }
  }
};
function bless(constructor) {
  return shadow(constructor, getBlessedProperties(constructor));
}
function shadow(constructor, properties) {
  const shadowConstructor = extend2(constructor);
  const shadowProperties = getShadowProperties(constructor.prototype, properties);
  Object.defineProperties(shadowConstructor.prototype, shadowProperties);
  return shadowConstructor;
}
function getBlessedProperties(constructor) {
  const blessings = readInheritableStaticArrayValues(constructor, "blessings");
  return blessings.reduce((blessedProperties, blessing) => {
    const properties = blessing(constructor);
    for (const key in properties) {
      const descriptor = blessedProperties[key] || {};
      blessedProperties[key] = Object.assign(descriptor, properties[key]);
    }
    return blessedProperties;
  }, {});
}
function getShadowProperties(prototype, properties) {
  return getOwnKeys(properties).reduce((shadowProperties, key) => {
    const descriptor = getShadowedDescriptor(prototype, properties, key);
    if (descriptor) {
      Object.assign(shadowProperties, { [key]: descriptor });
    }
    return shadowProperties;
  }, {});
}
function getShadowedDescriptor(prototype, properties, key) {
  const shadowingDescriptor = Object.getOwnPropertyDescriptor(prototype, key);
  const shadowedByValue = shadowingDescriptor && "value" in shadowingDescriptor;
  if (!shadowedByValue) {
    const descriptor = Object.getOwnPropertyDescriptor(properties, key).value;
    if (shadowingDescriptor) {
      descriptor.get = shadowingDescriptor.get || descriptor.get;
      descriptor.set = shadowingDescriptor.set || descriptor.set;
    }
    return descriptor;
  }
}
var getOwnKeys = (() => {
  if (typeof Object.getOwnPropertySymbols == "function") {
    return (object) => [...Object.getOwnPropertyNames(object), ...Object.getOwnPropertySymbols(object)];
  } else {
    return Object.getOwnPropertyNames;
  }
})();
var extend2 = (() => {
  function extendWithReflect(constructor) {
    function extended() {
      return Reflect.construct(constructor, arguments, new.target);
    }
    extended.prototype = Object.create(constructor.prototype, {
      constructor: { value: extended }
    });
    Reflect.setPrototypeOf(extended, constructor);
    return extended;
  }
  function testReflectExtension() {
    const a = function() {
      this.a.call(this);
    };
    const b = extendWithReflect(a);
    b.prototype.a = function() {
    };
    return new b();
  }
  try {
    testReflectExtension();
    return extendWithReflect;
  } catch (error2) {
    return (constructor) => class extended extends constructor {
    };
  }
})();
function blessDefinition(definition) {
  return {
    identifier: definition.identifier,
    controllerConstructor: bless(definition.controllerConstructor)
  };
}
var Module = class {
  constructor(application2, definition) {
    this.application = application2;
    this.definition = blessDefinition(definition);
    this.contextsByScope = /* @__PURE__ */ new WeakMap();
    this.connectedContexts = /* @__PURE__ */ new Set();
  }
  get identifier() {
    return this.definition.identifier;
  }
  get controllerConstructor() {
    return this.definition.controllerConstructor;
  }
  get contexts() {
    return Array.from(this.connectedContexts);
  }
  connectContextForScope(scope) {
    const context = this.fetchContextForScope(scope);
    this.connectedContexts.add(context);
    context.connect();
  }
  disconnectContextForScope(scope) {
    const context = this.contextsByScope.get(scope);
    if (context) {
      this.connectedContexts.delete(context);
      context.disconnect();
    }
  }
  fetchContextForScope(scope) {
    let context = this.contextsByScope.get(scope);
    if (!context) {
      context = new Context(this, scope);
      this.contextsByScope.set(scope, context);
    }
    return context;
  }
};
var ClassMap = class {
  constructor(scope) {
    this.scope = scope;
  }
  has(name) {
    return this.data.has(this.getDataKey(name));
  }
  get(name) {
    return this.getAll(name)[0];
  }
  getAll(name) {
    const tokenString = this.data.get(this.getDataKey(name)) || "";
    return tokenize(tokenString);
  }
  getAttributeName(name) {
    return this.data.getAttributeNameForKey(this.getDataKey(name));
  }
  getDataKey(name) {
    return `${name}-class`;
  }
  get data() {
    return this.scope.data;
  }
};
var DataMap = class {
  constructor(scope) {
    this.scope = scope;
  }
  get element() {
    return this.scope.element;
  }
  get identifier() {
    return this.scope.identifier;
  }
  get(key) {
    const name = this.getAttributeNameForKey(key);
    return this.element.getAttribute(name);
  }
  set(key, value) {
    const name = this.getAttributeNameForKey(key);
    this.element.setAttribute(name, value);
    return this.get(key);
  }
  has(key) {
    const name = this.getAttributeNameForKey(key);
    return this.element.hasAttribute(name);
  }
  delete(key) {
    if (this.has(key)) {
      const name = this.getAttributeNameForKey(key);
      this.element.removeAttribute(name);
      return true;
    } else {
      return false;
    }
  }
  getAttributeNameForKey(key) {
    return `data-${this.identifier}-${dasherize(key)}`;
  }
};
var Guide = class {
  constructor(logger) {
    this.warnedKeysByObject = /* @__PURE__ */ new WeakMap();
    this.logger = logger;
  }
  warn(object, key, message) {
    let warnedKeys = this.warnedKeysByObject.get(object);
    if (!warnedKeys) {
      warnedKeys = /* @__PURE__ */ new Set();
      this.warnedKeysByObject.set(object, warnedKeys);
    }
    if (!warnedKeys.has(key)) {
      warnedKeys.add(key);
      this.logger.warn(message, object);
    }
  }
};
function attributeValueContainsToken(attributeName, token) {
  return `[${attributeName}~="${token}"]`;
}
var TargetSet = class {
  constructor(scope) {
    this.scope = scope;
  }
  get element() {
    return this.scope.element;
  }
  get identifier() {
    return this.scope.identifier;
  }
  get schema() {
    return this.scope.schema;
  }
  has(targetName) {
    return this.find(targetName) != null;
  }
  find(...targetNames) {
    return targetNames.reduce((target, targetName) => target || this.findTarget(targetName) || this.findLegacyTarget(targetName), void 0);
  }
  findAll(...targetNames) {
    return targetNames.reduce((targets, targetName) => [
      ...targets,
      ...this.findAllTargets(targetName),
      ...this.findAllLegacyTargets(targetName)
    ], []);
  }
  findTarget(targetName) {
    const selector = this.getSelectorForTargetName(targetName);
    return this.scope.findElement(selector);
  }
  findAllTargets(targetName) {
    const selector = this.getSelectorForTargetName(targetName);
    return this.scope.findAllElements(selector);
  }
  getSelectorForTargetName(targetName) {
    const attributeName = this.schema.targetAttributeForScope(this.identifier);
    return attributeValueContainsToken(attributeName, targetName);
  }
  findLegacyTarget(targetName) {
    const selector = this.getLegacySelectorForTargetName(targetName);
    return this.deprecate(this.scope.findElement(selector), targetName);
  }
  findAllLegacyTargets(targetName) {
    const selector = this.getLegacySelectorForTargetName(targetName);
    return this.scope.findAllElements(selector).map((element) => this.deprecate(element, targetName));
  }
  getLegacySelectorForTargetName(targetName) {
    const targetDescriptor = `${this.identifier}.${targetName}`;
    return attributeValueContainsToken(this.schema.targetAttribute, targetDescriptor);
  }
  deprecate(element, targetName) {
    if (element) {
      const { identifier } = this;
      const attributeName = this.schema.targetAttribute;
      const revisedAttributeName = this.schema.targetAttributeForScope(identifier);
      this.guide.warn(element, `target:${targetName}`, `Please replace ${attributeName}="${identifier}.${targetName}" with ${revisedAttributeName}="${targetName}". The ${attributeName} attribute is deprecated and will be removed in a future version of Stimulus.`);
    }
    return element;
  }
  get guide() {
    return this.scope.guide;
  }
};
var OutletSet = class {
  constructor(scope, controllerElement) {
    this.scope = scope;
    this.controllerElement = controllerElement;
  }
  get element() {
    return this.scope.element;
  }
  get identifier() {
    return this.scope.identifier;
  }
  get schema() {
    return this.scope.schema;
  }
  has(outletName) {
    return this.find(outletName) != null;
  }
  find(...outletNames) {
    return outletNames.reduce((outlet, outletName) => outlet || this.findOutlet(outletName), void 0);
  }
  findAll(...outletNames) {
    return outletNames.reduce((outlets, outletName) => [...outlets, ...this.findAllOutlets(outletName)], []);
  }
  getSelectorForOutletName(outletName) {
    const attributeName = this.schema.outletAttributeForScope(this.identifier, outletName);
    return this.controllerElement.getAttribute(attributeName);
  }
  findOutlet(outletName) {
    const selector = this.getSelectorForOutletName(outletName);
    if (selector)
      return this.findElement(selector, outletName);
  }
  findAllOutlets(outletName) {
    const selector = this.getSelectorForOutletName(outletName);
    return selector ? this.findAllElements(selector, outletName) : [];
  }
  findElement(selector, outletName) {
    const elements = this.scope.queryElements(selector);
    return elements.filter((element) => this.matchesElement(element, selector, outletName))[0];
  }
  findAllElements(selector, outletName) {
    const elements = this.scope.queryElements(selector);
    return elements.filter((element) => this.matchesElement(element, selector, outletName));
  }
  matchesElement(element, selector, outletName) {
    const controllerAttribute = element.getAttribute(this.scope.schema.controllerAttribute) || "";
    return element.matches(selector) && controllerAttribute.split(" ").includes(outletName);
  }
};
var Scope = class _Scope {
  constructor(schema, element, identifier, logger) {
    this.targets = new TargetSet(this);
    this.classes = new ClassMap(this);
    this.data = new DataMap(this);
    this.containsElement = (element2) => {
      return element2.closest(this.controllerSelector) === this.element;
    };
    this.schema = schema;
    this.element = element;
    this.identifier = identifier;
    this.guide = new Guide(logger);
    this.outlets = new OutletSet(this.documentScope, element);
  }
  findElement(selector) {
    return this.element.matches(selector) ? this.element : this.queryElements(selector).find(this.containsElement);
  }
  findAllElements(selector) {
    return [
      ...this.element.matches(selector) ? [this.element] : [],
      ...this.queryElements(selector).filter(this.containsElement)
    ];
  }
  queryElements(selector) {
    return Array.from(this.element.querySelectorAll(selector));
  }
  get controllerSelector() {
    return attributeValueContainsToken(this.schema.controllerAttribute, this.identifier);
  }
  get isDocumentScope() {
    return this.element === document.documentElement;
  }
  get documentScope() {
    return this.isDocumentScope ? this : new _Scope(this.schema, document.documentElement, this.identifier, this.guide.logger);
  }
};
var ScopeObserver = class {
  constructor(element, schema, delegate) {
    this.element = element;
    this.schema = schema;
    this.delegate = delegate;
    this.valueListObserver = new ValueListObserver(this.element, this.controllerAttribute, this);
    this.scopesByIdentifierByElement = /* @__PURE__ */ new WeakMap();
    this.scopeReferenceCounts = /* @__PURE__ */ new WeakMap();
  }
  start() {
    this.valueListObserver.start();
  }
  stop() {
    this.valueListObserver.stop();
  }
  get controllerAttribute() {
    return this.schema.controllerAttribute;
  }
  parseValueForToken(token) {
    const { element, content: identifier } = token;
    return this.parseValueForElementAndIdentifier(element, identifier);
  }
  parseValueForElementAndIdentifier(element, identifier) {
    const scopesByIdentifier = this.fetchScopesByIdentifierForElement(element);
    let scope = scopesByIdentifier.get(identifier);
    if (!scope) {
      scope = this.delegate.createScopeForElementAndIdentifier(element, identifier);
      scopesByIdentifier.set(identifier, scope);
    }
    return scope;
  }
  elementMatchedValue(element, value) {
    const referenceCount = (this.scopeReferenceCounts.get(value) || 0) + 1;
    this.scopeReferenceCounts.set(value, referenceCount);
    if (referenceCount == 1) {
      this.delegate.scopeConnected(value);
    }
  }
  elementUnmatchedValue(element, value) {
    const referenceCount = this.scopeReferenceCounts.get(value);
    if (referenceCount) {
      this.scopeReferenceCounts.set(value, referenceCount - 1);
      if (referenceCount == 1) {
        this.delegate.scopeDisconnected(value);
      }
    }
  }
  fetchScopesByIdentifierForElement(element) {
    let scopesByIdentifier = this.scopesByIdentifierByElement.get(element);
    if (!scopesByIdentifier) {
      scopesByIdentifier = /* @__PURE__ */ new Map();
      this.scopesByIdentifierByElement.set(element, scopesByIdentifier);
    }
    return scopesByIdentifier;
  }
};
var Router = class {
  constructor(application2) {
    this.application = application2;
    this.scopeObserver = new ScopeObserver(this.element, this.schema, this);
    this.scopesByIdentifier = new Multimap();
    this.modulesByIdentifier = /* @__PURE__ */ new Map();
  }
  get element() {
    return this.application.element;
  }
  get schema() {
    return this.application.schema;
  }
  get logger() {
    return this.application.logger;
  }
  get controllerAttribute() {
    return this.schema.controllerAttribute;
  }
  get modules() {
    return Array.from(this.modulesByIdentifier.values());
  }
  get contexts() {
    return this.modules.reduce((contexts, module) => contexts.concat(module.contexts), []);
  }
  start() {
    this.scopeObserver.start();
  }
  stop() {
    this.scopeObserver.stop();
  }
  loadDefinition(definition) {
    this.unloadIdentifier(definition.identifier);
    const module = new Module(this.application, definition);
    this.connectModule(module);
    const afterLoad = definition.controllerConstructor.afterLoad;
    if (afterLoad) {
      afterLoad.call(definition.controllerConstructor, definition.identifier, this.application);
    }
  }
  unloadIdentifier(identifier) {
    const module = this.modulesByIdentifier.get(identifier);
    if (module) {
      this.disconnectModule(module);
    }
  }
  getContextForElementAndIdentifier(element, identifier) {
    const module = this.modulesByIdentifier.get(identifier);
    if (module) {
      return module.contexts.find((context) => context.element == element);
    }
  }
  proposeToConnectScopeForElementAndIdentifier(element, identifier) {
    const scope = this.scopeObserver.parseValueForElementAndIdentifier(element, identifier);
    if (scope) {
      this.scopeObserver.elementMatchedValue(scope.element, scope);
    } else {
      console.error(`Couldn't find or create scope for identifier: "${identifier}" and element:`, element);
    }
  }
  handleError(error2, message, detail) {
    this.application.handleError(error2, message, detail);
  }
  createScopeForElementAndIdentifier(element, identifier) {
    return new Scope(this.schema, element, identifier, this.logger);
  }
  scopeConnected(scope) {
    this.scopesByIdentifier.add(scope.identifier, scope);
    const module = this.modulesByIdentifier.get(scope.identifier);
    if (module) {
      module.connectContextForScope(scope);
    }
  }
  scopeDisconnected(scope) {
    this.scopesByIdentifier.delete(scope.identifier, scope);
    const module = this.modulesByIdentifier.get(scope.identifier);
    if (module) {
      module.disconnectContextForScope(scope);
    }
  }
  connectModule(module) {
    this.modulesByIdentifier.set(module.identifier, module);
    const scopes = this.scopesByIdentifier.getValuesForKey(module.identifier);
    scopes.forEach((scope) => module.connectContextForScope(scope));
  }
  disconnectModule(module) {
    this.modulesByIdentifier.delete(module.identifier);
    const scopes = this.scopesByIdentifier.getValuesForKey(module.identifier);
    scopes.forEach((scope) => module.disconnectContextForScope(scope));
  }
};
var defaultSchema = {
  controllerAttribute: "data-controller",
  actionAttribute: "data-action",
  targetAttribute: "data-target",
  targetAttributeForScope: (identifier) => `data-${identifier}-target`,
  outletAttributeForScope: (identifier, outlet) => `data-${identifier}-${outlet}-outlet`,
  keyMappings: Object.assign(Object.assign({ enter: "Enter", tab: "Tab", esc: "Escape", space: " ", up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", home: "Home", end: "End", page_up: "PageUp", page_down: "PageDown" }, objectFromEntries("abcdefghijklmnopqrstuvwxyz".split("").map((c) => [c, c]))), objectFromEntries("0123456789".split("").map((n) => [n, n])))
};
function objectFromEntries(array) {
  return array.reduce((memo, [k, v]) => Object.assign(Object.assign({}, memo), { [k]: v }), {});
}
var Application = class {
  constructor(element = document.documentElement, schema = defaultSchema) {
    this.logger = console;
    this.debug = false;
    this.logDebugActivity = (identifier, functionName, detail = {}) => {
      if (this.debug) {
        this.logFormattedMessage(identifier, functionName, detail);
      }
    };
    this.element = element;
    this.schema = schema;
    this.dispatcher = new Dispatcher(this);
    this.router = new Router(this);
    this.actionDescriptorFilters = Object.assign({}, defaultActionDescriptorFilters);
  }
  static start(element, schema) {
    const application2 = new this(element, schema);
    application2.start();
    return application2;
  }
  async start() {
    await domReady();
    this.logDebugActivity("application", "starting");
    this.dispatcher.start();
    this.router.start();
    this.logDebugActivity("application", "start");
  }
  stop() {
    this.logDebugActivity("application", "stopping");
    this.dispatcher.stop();
    this.router.stop();
    this.logDebugActivity("application", "stop");
  }
  register(identifier, controllerConstructor) {
    this.load({ identifier, controllerConstructor });
  }
  registerActionOption(name, filter) {
    this.actionDescriptorFilters[name] = filter;
  }
  load(head, ...rest) {
    const definitions = Array.isArray(head) ? head : [head, ...rest];
    definitions.forEach((definition) => {
      if (definition.controllerConstructor.shouldLoad) {
        this.router.loadDefinition(definition);
      }
    });
  }
  unload(head, ...rest) {
    const identifiers = Array.isArray(head) ? head : [head, ...rest];
    identifiers.forEach((identifier) => this.router.unloadIdentifier(identifier));
  }
  get controllers() {
    return this.router.contexts.map((context) => context.controller);
  }
  getControllerForElementAndIdentifier(element, identifier) {
    const context = this.router.getContextForElementAndIdentifier(element, identifier);
    return context ? context.controller : null;
  }
  handleError(error2, message, detail) {
    var _a;
    this.logger.error(`%s

%o

%o`, message, error2, detail);
    (_a = window.onerror) === null || _a === void 0 ? void 0 : _a.call(window, message, "", 0, 0, error2);
  }
  logFormattedMessage(identifier, functionName, detail = {}) {
    detail = Object.assign({ application: this }, detail);
    this.logger.groupCollapsed(`${identifier} #${functionName}`);
    this.logger.log("details:", Object.assign({}, detail));
    this.logger.groupEnd();
  }
};
function domReady() {
  return new Promise((resolve) => {
    if (document.readyState == "loading") {
      document.addEventListener("DOMContentLoaded", () => resolve());
    } else {
      resolve();
    }
  });
}
function ClassPropertiesBlessing(constructor) {
  const classes = readInheritableStaticArrayValues(constructor, "classes");
  return classes.reduce((properties, classDefinition) => {
    return Object.assign(properties, propertiesForClassDefinition(classDefinition));
  }, {});
}
function propertiesForClassDefinition(key) {
  return {
    [`${key}Class`]: {
      get() {
        const { classes } = this;
        if (classes.has(key)) {
          return classes.get(key);
        } else {
          const attribute = classes.getAttributeName(key);
          throw new Error(`Missing attribute "${attribute}"`);
        }
      }
    },
    [`${key}Classes`]: {
      get() {
        return this.classes.getAll(key);
      }
    },
    [`has${capitalize(key)}Class`]: {
      get() {
        return this.classes.has(key);
      }
    }
  };
}
function OutletPropertiesBlessing(constructor) {
  const outlets = readInheritableStaticArrayValues(constructor, "outlets");
  return outlets.reduce((properties, outletDefinition) => {
    return Object.assign(properties, propertiesForOutletDefinition(outletDefinition));
  }, {});
}
function getOutletController(controller, element, identifier) {
  return controller.application.getControllerForElementAndIdentifier(element, identifier);
}
function getControllerAndEnsureConnectedScope(controller, element, outletName) {
  let outletController = getOutletController(controller, element, outletName);
  if (outletController)
    return outletController;
  controller.application.router.proposeToConnectScopeForElementAndIdentifier(element, outletName);
  outletController = getOutletController(controller, element, outletName);
  if (outletController)
    return outletController;
}
function propertiesForOutletDefinition(name) {
  const camelizedName = namespaceCamelize(name);
  return {
    [`${camelizedName}Outlet`]: {
      get() {
        const outletElement = this.outlets.find(name);
        const selector = this.outlets.getSelectorForOutletName(name);
        if (outletElement) {
          const outletController = getControllerAndEnsureConnectedScope(this, outletElement, name);
          if (outletController)
            return outletController;
          throw new Error(`The provided outlet element is missing an outlet controller "${name}" instance for host controller "${this.identifier}"`);
        }
        throw new Error(`Missing outlet element "${name}" for host controller "${this.identifier}". Stimulus couldn't find a matching outlet element using selector "${selector}".`);
      }
    },
    [`${camelizedName}Outlets`]: {
      get() {
        const outlets = this.outlets.findAll(name);
        if (outlets.length > 0) {
          return outlets.map((outletElement) => {
            const outletController = getControllerAndEnsureConnectedScope(this, outletElement, name);
            if (outletController)
              return outletController;
            console.warn(`The provided outlet element is missing an outlet controller "${name}" instance for host controller "${this.identifier}"`, outletElement);
          }).filter((controller) => controller);
        }
        return [];
      }
    },
    [`${camelizedName}OutletElement`]: {
      get() {
        const outletElement = this.outlets.find(name);
        const selector = this.outlets.getSelectorForOutletName(name);
        if (outletElement) {
          return outletElement;
        } else {
          throw new Error(`Missing outlet element "${name}" for host controller "${this.identifier}". Stimulus couldn't find a matching outlet element using selector "${selector}".`);
        }
      }
    },
    [`${camelizedName}OutletElements`]: {
      get() {
        return this.outlets.findAll(name);
      }
    },
    [`has${capitalize(camelizedName)}Outlet`]: {
      get() {
        return this.outlets.has(name);
      }
    }
  };
}
function TargetPropertiesBlessing(constructor) {
  const targets = readInheritableStaticArrayValues(constructor, "targets");
  return targets.reduce((properties, targetDefinition) => {
    return Object.assign(properties, propertiesForTargetDefinition(targetDefinition));
  }, {});
}
function propertiesForTargetDefinition(name) {
  return {
    [`${name}Target`]: {
      get() {
        const target = this.targets.find(name);
        if (target) {
          return target;
        } else {
          throw new Error(`Missing target element "${name}" for "${this.identifier}" controller`);
        }
      }
    },
    [`${name}Targets`]: {
      get() {
        return this.targets.findAll(name);
      }
    },
    [`has${capitalize(name)}Target`]: {
      get() {
        return this.targets.has(name);
      }
    }
  };
}
function ValuePropertiesBlessing(constructor) {
  const valueDefinitionPairs = readInheritableStaticObjectPairs(constructor, "values");
  const propertyDescriptorMap = {
    valueDescriptorMap: {
      get() {
        return valueDefinitionPairs.reduce((result, valueDefinitionPair) => {
          const valueDescriptor = parseValueDefinitionPair(valueDefinitionPair, this.identifier);
          const attributeName = this.data.getAttributeNameForKey(valueDescriptor.key);
          return Object.assign(result, { [attributeName]: valueDescriptor });
        }, {});
      }
    }
  };
  return valueDefinitionPairs.reduce((properties, valueDefinitionPair) => {
    return Object.assign(properties, propertiesForValueDefinitionPair(valueDefinitionPair));
  }, propertyDescriptorMap);
}
function propertiesForValueDefinitionPair(valueDefinitionPair, controller) {
  const definition = parseValueDefinitionPair(valueDefinitionPair, controller);
  const { key, name, reader: read, writer: write } = definition;
  return {
    [name]: {
      get() {
        const value = this.data.get(key);
        if (value !== null) {
          return read(value);
        } else {
          return definition.defaultValue;
        }
      },
      set(value) {
        if (value === void 0) {
          this.data.delete(key);
        } else {
          this.data.set(key, write(value));
        }
      }
    },
    [`has${capitalize(name)}`]: {
      get() {
        return this.data.has(key) || definition.hasCustomDefaultValue;
      }
    }
  };
}
function parseValueDefinitionPair([token, typeDefinition], controller) {
  return valueDescriptorForTokenAndTypeDefinition({
    controller,
    token,
    typeDefinition
  });
}
function parseValueTypeConstant(constant) {
  switch (constant) {
    case Array:
      return "array";
    case Boolean:
      return "boolean";
    case Number:
      return "number";
    case Object:
      return "object";
    case String:
      return "string";
  }
}
function parseValueTypeDefault(defaultValue) {
  switch (typeof defaultValue) {
    case "boolean":
      return "boolean";
    case "number":
      return "number";
    case "string":
      return "string";
  }
  if (Array.isArray(defaultValue))
    return "array";
  if (Object.prototype.toString.call(defaultValue) === "[object Object]")
    return "object";
}
function parseValueTypeObject(payload) {
  const { controller, token, typeObject } = payload;
  const hasType = isSomething(typeObject.type);
  const hasDefault = isSomething(typeObject.default);
  const fullObject = hasType && hasDefault;
  const onlyType = hasType && !hasDefault;
  const onlyDefault = !hasType && hasDefault;
  const typeFromObject = parseValueTypeConstant(typeObject.type);
  const typeFromDefaultValue = parseValueTypeDefault(payload.typeObject.default);
  if (onlyType)
    return typeFromObject;
  if (onlyDefault)
    return typeFromDefaultValue;
  if (typeFromObject !== typeFromDefaultValue) {
    const propertyPath = controller ? `${controller}.${token}` : token;
    throw new Error(`The specified default value for the Stimulus Value "${propertyPath}" must match the defined type "${typeFromObject}". The provided default value of "${typeObject.default}" is of type "${typeFromDefaultValue}".`);
  }
  if (fullObject)
    return typeFromObject;
}
function parseValueTypeDefinition(payload) {
  const { controller, token, typeDefinition } = payload;
  const typeObject = { controller, token, typeObject: typeDefinition };
  const typeFromObject = parseValueTypeObject(typeObject);
  const typeFromDefaultValue = parseValueTypeDefault(typeDefinition);
  const typeFromConstant = parseValueTypeConstant(typeDefinition);
  const type = typeFromObject || typeFromDefaultValue || typeFromConstant;
  if (type)
    return type;
  const propertyPath = controller ? `${controller}.${typeDefinition}` : token;
  throw new Error(`Unknown value type "${propertyPath}" for "${token}" value`);
}
function defaultValueForDefinition(typeDefinition) {
  const constant = parseValueTypeConstant(typeDefinition);
  if (constant)
    return defaultValuesByType[constant];
  const hasDefault = hasProperty(typeDefinition, "default");
  const hasType = hasProperty(typeDefinition, "type");
  const typeObject = typeDefinition;
  if (hasDefault)
    return typeObject.default;
  if (hasType) {
    const { type } = typeObject;
    const constantFromType = parseValueTypeConstant(type);
    if (constantFromType)
      return defaultValuesByType[constantFromType];
  }
  return typeDefinition;
}
function valueDescriptorForTokenAndTypeDefinition(payload) {
  const { token, typeDefinition } = payload;
  const key = `${dasherize(token)}-value`;
  const type = parseValueTypeDefinition(payload);
  return {
    type,
    key,
    name: camelize(key),
    get defaultValue() {
      return defaultValueForDefinition(typeDefinition);
    },
    get hasCustomDefaultValue() {
      return parseValueTypeDefault(typeDefinition) !== void 0;
    },
    reader: readers[type],
    writer: writers[type] || writers.default
  };
}
var defaultValuesByType = {
  get array() {
    return [];
  },
  boolean: false,
  number: 0,
  get object() {
    return {};
  },
  string: ""
};
var readers = {
  array(value) {
    const array = JSON.parse(value);
    if (!Array.isArray(array)) {
      throw new TypeError(`expected value of type "array" but instead got value "${value}" of type "${parseValueTypeDefault(array)}"`);
    }
    return array;
  },
  boolean(value) {
    return !(value == "0" || String(value).toLowerCase() == "false");
  },
  number(value) {
    return Number(value.replace(/_/g, ""));
  },
  object(value) {
    const object = JSON.parse(value);
    if (object === null || typeof object != "object" || Array.isArray(object)) {
      throw new TypeError(`expected value of type "object" but instead got value "${value}" of type "${parseValueTypeDefault(object)}"`);
    }
    return object;
  },
  string(value) {
    return value;
  }
};
var writers = {
  default: writeString,
  array: writeJSON,
  object: writeJSON
};
function writeJSON(value) {
  return JSON.stringify(value);
}
function writeString(value) {
  return `${value}`;
}
var Controller = class {
  constructor(context) {
    this.context = context;
  }
  static get shouldLoad() {
    return true;
  }
  static afterLoad(_identifier, _application) {
    return;
  }
  get application() {
    return this.context.application;
  }
  get scope() {
    return this.context.scope;
  }
  get element() {
    return this.scope.element;
  }
  get identifier() {
    return this.scope.identifier;
  }
  get targets() {
    return this.scope.targets;
  }
  get outlets() {
    return this.scope.outlets;
  }
  get classes() {
    return this.scope.classes;
  }
  get data() {
    return this.scope.data;
  }
  initialize() {
  }
  connect() {
  }
  disconnect() {
  }
  dispatch(eventName, { target = this.element, detail = {}, prefix = this.identifier, bubbles = true, cancelable = true } = {}) {
    const type = prefix ? `${prefix}:${eventName}` : eventName;
    const event = new CustomEvent(type, { detail, bubbles, cancelable });
    target.dispatchEvent(event);
    return event;
  }
};
Controller.blessings = [
  ClassPropertiesBlessing,
  TargetPropertiesBlessing,
  ValuePropertiesBlessing,
  OutletPropertiesBlessing
];
Controller.targets = [];
Controller.outlets = [];
Controller.values = {};

// app/javascript/channels/voice_notification_channel.ts
var import_pusher_js = __toESM(require_pusher());
var VoiceNotificationManager = class {
  constructor() {
    this.pusher = null;
    this.channel = null;
    this.notificationContainer = null;
    this.currentNotification = null;
    this.countdownInterval = null;
    this.ringtoneInterval = null;
    this.userId = null;
  }
  connect() {
    const userMeta = document.querySelector('meta[name="current-user-id"]');
    const pusherKeyMeta = document.querySelector('meta[name="pusher-key"]');
    const pusherClusterMeta = document.querySelector('meta[name="pusher-cluster"]');
    if (!userMeta || !pusherKeyMeta) {
      console.log("[VoiceNotification] Missing user or Pusher config");
      return;
    }
    this.userId = parseInt(userMeta.getAttribute("content") || "0");
    const pusherKey = pusherKeyMeta.getAttribute("content") || "";
    const pusherCluster = pusherClusterMeta?.getAttribute("content") || "ap3";
    if (!this.userId || !pusherKey) {
      console.log("[VoiceNotification] Invalid user ID or Pusher key");
      return;
    }
    console.log("[VoiceNotification] Connecting to Pusher...");
    this.pusher = new import_pusher_js.default(pusherKey, {
      cluster: pusherCluster,
      authEndpoint: "/pusher/auth",
      auth: {
        headers: {
          "X-CSRF-Token": this.getCSRFToken()
        }
      }
    });
    this.channel = this.pusher.subscribe(`private-voice-notifications-${this.userId}`);
    this.channel.bind("pusher:subscription_succeeded", () => {
      console.log("[VoiceNotification] Connected successfully!");
    });
    this.channel.bind("pusher:subscription_error", (error2) => {
      console.log("[VoiceNotification] Connection error:", error2);
    });
    this.channel.bind("incoming-call", (data) => {
      console.log("[VoiceNotification] Received incoming call:", data);
      this.showIncomingCallNotification(data);
    });
    this.channel.bind("request-accepted", (data) => {
      console.log("[VoiceNotification] Request accepted:", data);
      this.handleRequestAccepted(data);
    });
    this.channel.bind("request-rejected", (data) => {
      console.log("[VoiceNotification] Request rejected:", data);
      this.showRejectedNotification(data);
    });
    this.channel.bind("webrtc-offer", (data) => {
      console.log("[VoiceNotification] Received WebRTC offer");
      this.handleWebRTCOffer(data);
    });
    this.channel.bind("webrtc-answer", (data) => {
      console.log("[VoiceNotification] Received WebRTC answer");
      this.handleWebRTCAnswer(data);
    });
    this.channel.bind("webrtc-ice-candidate", (data) => {
      console.log("[VoiceNotification] Received ICE candidate");
      this.handleWebRTCIceCandidate(data);
    });
    this.channel.bind("webrtc-hangup", (data) => {
      console.log("[VoiceNotification] Received hangup");
      this.handleWebRTCHangup(data);
    });
    this.createNotificationContainer();
  }
  disconnect() {
    if (this.channel) {
      this.channel.unbind_all();
      this.pusher?.unsubscribe(`private-voice-notifications-${this.userId}`);
    }
    if (this.pusher) {
      this.pusher.disconnect();
    }
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }
  createNotificationContainer() {
    if (document.getElementById("voice-notification-container")) return;
    const container = document.createElement("div");
    container.id = "voice-notification-container";
    container.style.cssText = "position: fixed; top: 16px; right: 16px; z-index: 9999; display: flex; flex-direction: column; gap: 8px;";
    document.body.appendChild(container);
    this.notificationContainer = container;
  }
  showIncomingCallNotification(data) {
    this.clearCurrentNotification();
    const expiresAt = new Date(data.expires_at);
    const notification = document.createElement("div");
    notification.id = `voice-notification-${data.request_id}`;
    notification.style.cssText = "background: linear-gradient(to right, #4f46e5, #7c3aed); color: white; border-radius: 16px; padding: 24px; max-width: 350px; box-shadow: 0 25px 50px rgba(0,0,0,0.5); border: 1px solid rgba(99, 102, 241, 0.3);";
    notification.innerHTML = `
      <div style="display: flex; align-items: flex-start; gap: 16px;">
        <div style="flex-shrink: 0;">
          <div style="width: 56px; height: 56px; background: rgba(255,255,255,0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
            <svg style="width: 32px; height: 32px; color: white;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
            </svg>
          </div>
        </div>
        <div style="flex: 1; min-width: 0;">
          <p style="font-size: 18px; font-weight: bold; margin: 0;">\uC74C\uC131 \uC5F0\uACB0 \uC694\uCCAD</p>
          <p style="font-size: 14px; color: #c7d2fe; margin-top: 4px;">
            <span style="font-weight: 600;">${this.escapeHtml(data.caller_name)}</span>\uB2D8\uC774
          </p>
          <p style="font-size: 14px; color: #c7d2fe;">
            <span style="font-weight: 500; color: #fde047;">${this.escapeHtml(data.channel_name)}</span> \uCC44\uB110\uB85C \uCD08\uB300\uD569\uB2C8\uB2E4
          </p>
          <p style="font-size: 12px; color: #a5b4fc; margin-top: 8px;">
            <span id="countdown-${data.request_id}" style="font-family: monospace; background: rgba(255,255,255,0.1); padding: 2px 8px; border-radius: 4px;">30</span>\uCD08 \uD6C4 \uB9CC\uB8CC
          </p>
        </div>
      </div>
      <div style="display: flex; gap: 12px; margin-top: 16px;">
        <button onclick="window.voiceNotificationManager.respondToCall(${data.request_id}, true)"
                style="flex: 1; background: #10b981; color: white; font-weight: bold; padding: 12px 16px; border-radius: 12px; border: none; cursor: pointer;">
          \uC218\uB77D
        </button>
        <button onclick="window.voiceNotificationManager.respondToCall(${data.request_id}, false)"
                style="flex: 1; background: rgba(239, 68, 68, 0.8); color: white; font-weight: bold; padding: 12px 16px; border-radius: 12px; border: none; cursor: pointer;">
          \uAC70\uC808
        </button>
      </div>
    `;
    this.notificationContainer?.appendChild(notification);
    this.currentNotification = notification;
    this.startCountdown(data.request_id, expiresAt);
    this.playNotificationSound();
  }
  startCountdown(requestId, expiresAt) {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
    const countdownEl = document.getElementById(`countdown-${requestId}`);
    this.countdownInterval = window.setInterval(() => {
      const remaining = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1e3));
      if (countdownEl) {
        countdownEl.textContent = remaining.toString();
      }
      if (remaining <= 0) {
        this.clearCurrentNotification();
        this.showToast("\uC5F0\uACB0 \uC694\uCCAD\uC774 \uB9CC\uB8CC\uB418\uC5C8\uC2B5\uB2C8\uB2E4", "warning");
      }
    }, 1e3);
  }
  handleRequestAccepted(data) {
    this.showToast(`${data.callee_name}\uB2D8\uC774 \uC5F0\uACB0 \uC694\uCCAD\uC744 \uC218\uB77D\uD588\uC2B5\uB2C8\uB2E4!`, "success");
    const webRTCManager2 = window.webRTCManager;
    if (webRTCManager2) {
      webRTCManager2.startCall(data.callee_id, data.callee_name);
    }
  }
  showRejectedNotification(data) {
    this.showToast(`${data.callee_name}\uB2D8\uC774 \uC5F0\uACB0 \uC694\uCCAD\uC744 \uAC70\uC808\uD588\uC2B5\uB2C8\uB2E4`, "error");
  }
  handleWebRTCOffer(data) {
    const webRTCManager2 = window.webRTCManager;
    if (webRTCManager2) {
      webRTCManager2.handleOffer(data.data, data.sender_id, data.sender_name);
    }
  }
  handleWebRTCAnswer(data) {
    const webRTCManager2 = window.webRTCManager;
    if (webRTCManager2) {
      webRTCManager2.handleAnswer(data.data);
    }
  }
  handleWebRTCIceCandidate(data) {
    const webRTCManager2 = window.webRTCManager;
    if (webRTCManager2) {
      webRTCManager2.handleIceCandidate(data.data);
    }
  }
  handleWebRTCHangup(data) {
    const webRTCManager2 = window.webRTCManager;
    if (webRTCManager2) {
      webRTCManager2.handleHangup();
    }
    this.showToast(`${data.sender_name}\uB2D8\uC774 \uC5F0\uACB0\uC744 \uC885\uB8CC\uD588\uC2B5\uB2C8\uB2E4`, "info");
  }
  showToast(message, type) {
    const bgColors = {
      success: "#059669",
      error: "#dc2626",
      warning: "#d97706",
      info: "#2563eb"
    };
    const toast = document.createElement("div");
    toast.style.cssText = `background: ${bgColors[type] || bgColors.info}; color: white; padding: 12px 16px; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.3); max-width: 320px; font-weight: 500; margin-bottom: 8px;`;
    toast.textContent = this.escapeHtml(message);
    this.notificationContainer?.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 5e3);
  }
  async respondToCall(requestId, accepted) {
    this.clearCurrentNotification();
    try {
      const response = await fetch("/voice/respond", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": this.getCSRFToken()
        },
        body: JSON.stringify({ request_id: requestId, accepted })
      });
      const data = await response.json();
      if (data.success) {
        if (accepted) {
          this.showToast("\uC5F0\uACB0 \uC694\uCCAD\uC744 \uC218\uB77D\uD588\uC2B5\uB2C8\uB2E4", "success");
        } else {
          this.showToast("\uC5F0\uACB0 \uC694\uCCAD\uC744 \uAC70\uC808\uD588\uC2B5\uB2C8\uB2E4", "info");
        }
      } else {
        this.showToast(data.error || "\uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4", "error");
      }
    } catch (error2) {
      console.error("Failed to respond to call:", error2);
      this.showToast("\uC694\uCCAD \uCC98\uB9AC \uC911 \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4", "error");
    }
  }
  clearCurrentNotification() {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
    if (this.currentNotification) {
      this.currentNotification.remove();
      this.currentNotification = null;
    }
    this.stopNotificationSound();
  }
  playNotificationSound() {
    this.stopNotificationSound();
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const playRing = () => {
        const osc1 = audioContext.createOscillator();
        const gain1 = audioContext.createGain();
        osc1.connect(gain1);
        gain1.connect(audioContext.destination);
        osc1.frequency.value = 880;
        osc1.type = "sine";
        gain1.gain.setValueAtTime(0.3, audioContext.currentTime);
        gain1.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        osc1.start(audioContext.currentTime);
        osc1.stop(audioContext.currentTime + 0.3);
        setTimeout(() => {
          const osc2 = audioContext.createOscillator();
          const gain2 = audioContext.createGain();
          osc2.connect(gain2);
          gain2.connect(audioContext.destination);
          osc2.frequency.value = 1100;
          osc2.type = "sine";
          gain2.gain.setValueAtTime(0.3, audioContext.currentTime);
          gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
          osc2.start(audioContext.currentTime);
          osc2.stop(audioContext.currentTime + 0.3);
        }, 200);
        setTimeout(() => {
          const osc3 = audioContext.createOscillator();
          const gain3 = audioContext.createGain();
          osc3.connect(gain3);
          gain3.connect(audioContext.destination);
          osc3.frequency.value = 880;
          osc3.type = "sine";
          gain3.gain.setValueAtTime(0.3, audioContext.currentTime);
          gain3.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
          osc3.start(audioContext.currentTime);
          osc3.stop(audioContext.currentTime + 0.3);
        }, 400);
      };
      playRing();
      let repeatCount = 0;
      const maxRepeats = 15;
      this.ringtoneInterval = window.setInterval(() => {
        repeatCount++;
        if (repeatCount >= maxRepeats) {
          this.stopNotificationSound();
          return;
        }
        playRing();
      }, 2e3);
    } catch (e) {
      console.error("[VoiceNotification] Failed to play sound:", e);
    }
  }
  stopNotificationSound() {
    if (this.ringtoneInterval) {
      clearInterval(this.ringtoneInterval);
      this.ringtoneInterval = null;
    }
  }
  getCSRFToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta?.getAttribute("content") || "";
  }
  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
};
var voiceNotificationManager = new VoiceNotificationManager();
function initVoiceNotification() {
  const userMeta = document.querySelector('meta[name="current-user-id"]');
  if (userMeta) {
    if (!voiceNotificationManager.pusher) {
      console.log("[VoiceNotification] Initializing...");
      voiceNotificationManager.connect();
    } else {
      console.log("[VoiceNotification] Already connected, user:", voiceNotificationManager.userId);
    }
  } else {
    console.log("[VoiceNotification] No user logged in");
  }
}
window.voiceNotificationManager = voiceNotificationManager;
console.log("[VoiceNotification] Module loaded");
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    console.log("[VoiceNotification] DOMContentLoaded fired");
    initVoiceNotification();
  });
} else {
  console.log("[VoiceNotification] DOM already ready, connecting now...");
  initVoiceNotification();
}
document.addEventListener("turbo:load", () => {
  console.log("[VoiceNotification] turbo:load fired");
  initVoiceNotification();
});
document.addEventListener("turbo:render", () => {
  console.log("[VoiceNotification] turbo:render fired");
  initVoiceNotification();
});

// app/javascript/channels/webrtc_manager.ts
var WebRTCManager = class {
  constructor() {
    this.peerConnection = null;
    this.localStream = null;
    this.remoteStream = null;
    this.targetUserId = null;
    this.onStateChange = null;
    this.connectionState = "idle";
    this.remotePeerName = "";
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 3;
    this.pendingCandidates = [];
    // ICE servers with STUN and TURN for reliable connectivity
    this.config = {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun2.l.google.com:19302" },
        { urls: "stun:stun3.l.google.com:19302" },
        { urls: "stun:stun4.l.google.com:19302" },
        // 무료 TURN 서버 (OpenRelay)
        {
          urls: "turn:openrelay.metered.ca:80",
          username: "openrelayproject",
          credential: "openrelayproject"
        },
        {
          urls: "turn:openrelay.metered.ca:443",
          username: "openrelayproject",
          credential: "openrelayproject"
        },
        {
          urls: "turn:openrelay.metered.ca:443?transport=tcp",
          username: "openrelayproject",
          credential: "openrelayproject"
        }
      ]
    };
  }
  setOnStateChange(callback) {
    this.onStateChange = callback;
  }
  updateState(state, peerName) {
    this.connectionState = state;
    if (peerName) {
      this.remotePeerName = peerName;
    }
    if (this.onStateChange) {
      this.onStateChange(state, this.remotePeerName);
    }
  }
  getConnectionState() {
    return this.connectionState;
  }
  getRemotePeerName() {
    return this.remotePeerName;
  }
  // Get CSRF token for API calls
  getCSRFToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta?.getAttribute("content") || "";
  }
  // Send signaling data via HTTP API
  async sendSignal(targetUserId, signalType, data) {
    try {
      await fetch("/voice/signal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": this.getCSRFToken()
        },
        body: JSON.stringify({
          target_user_id: targetUserId,
          signal_type: signalType,
          data
        })
      });
    } catch (error2) {
      console.error("[WebRTC] Failed to send signal:", error2);
    }
  }
  // Get voice settings from localStorage
  getVoiceSettings() {
    try {
      const settings = localStorage.getItem("voiceSettings");
      return settings ? JSON.parse(settings) : {};
    } catch {
      return {};
    }
  }
  // Get local audio stream with high quality settings from user preferences
  async getLocalStream() {
    if (this.localStream) {
      return this.localStream;
    }
    const settings = this.getVoiceSettings();
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: settings.echoCancellation !== false,
          noiseSuppression: settings.noiseSuppression !== false,
          autoGainControl: settings.autoGainControl !== false,
          sampleRate: 48e3,
          sampleSize: 16,
          channelCount: 1
        },
        video: false
      });
      console.log("[WebRTC] Got local audio stream with settings:", settings);
      return this.localStream;
    } catch (error2) {
      console.error("[WebRTC] Failed to get local stream:", error2);
      throw new Error("\uB9C8\uC774\uD06C \uC811\uADFC \uAD8C\uD55C\uC774 \uD544\uC694\uD569\uB2C8\uB2E4");
    }
  }
  // Check if PTT mode is enabled
  isPTTEnabled() {
    const settings = this.getVoiceSettings();
    return settings.ptt === true;
  }
  // Optimize audio codec for better quality
  preferOpusCodec(description) {
    if (!description.sdp) return description;
    let sdp = description.sdp;
    sdp = sdp.replace(
      /a=fmtp:111 /g,
      "a=fmtp:111 maxaveragebitrate=128000;stereo=0;sprop-stereo=0;useinbandfec=1;"
    );
    return {
      type: description.type,
      sdp
    };
  }
  // Create and configure peer connection
  createPeerConnection() {
    const pc = new RTCPeerConnection(this.config);
    pc.onicecandidate = (event) => {
      if (event.candidate && this.targetUserId) {
        console.log("[WebRTC] Sending ICE candidate");
        this.sendSignal(this.targetUserId, "ice-candidate", event.candidate.toJSON());
      }
    };
    pc.onconnectionstatechange = () => {
      console.log("[WebRTC] Connection state:", pc.connectionState);
      switch (pc.connectionState) {
        case "connecting":
          this.updateState("connecting");
          break;
        case "connected":
          this.updateState("connected");
          break;
        case "disconnected":
        case "failed":
        case "closed":
          this.updateState("disconnected");
          break;
      }
    };
    pc.oniceconnectionstatechange = () => {
      console.log("[WebRTC] ICE connection state:", pc.iceConnectionState);
      if (pc.iceConnectionState === "failed") {
        console.log("[WebRTC] ICE connection failed, attempting restart");
        this.handleIceFailure();
      } else if (pc.iceConnectionState === "disconnected") {
        setTimeout(() => {
          if (pc.iceConnectionState === "disconnected") {
            console.log("[WebRTC] ICE still disconnected, attempting restart");
            this.handleIceFailure();
          }
        }, 3e3);
      } else if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
        this.reconnectAttempts = 0;
      }
    };
    pc.onicegatheringstatechange = () => {
      console.log("[WebRTC] ICE gathering state:", pc.iceGatheringState);
    };
    pc.ontrack = (event) => {
      console.log("[WebRTC] Received remote track");
      this.remoteStream = event.streams[0];
      this.playRemoteAudio();
    };
    return pc;
  }
  // Start a call (caller side)
  async startCall(targetUserId, targetUserName) {
    console.log("[WebRTC] Starting call to user:", targetUserId);
    this.targetUserId = targetUserId;
    this.remotePeerName = targetUserName;
    this.updateState("connecting", targetUserName);
    try {
      const stream = await this.getLocalStream();
      this.peerConnection = this.createPeerConnection();
      stream.getTracks().forEach((track) => {
        this.peerConnection.addTrack(track, stream);
      });
      const offer = await this.peerConnection.createOffer();
      const optimizedOffer = this.preferOpusCodec(offer);
      await this.peerConnection.setLocalDescription(optimizedOffer);
      console.log("[WebRTC] Sending offer with optimized audio");
      await this.sendSignal(targetUserId, "offer", {
        type: optimizedOffer.type,
        sdp: optimizedOffer.sdp
      });
    } catch (error2) {
      console.error("[WebRTC] Failed to start call:", error2);
      this.endCall();
      throw error2;
    }
  }
  // Handle incoming offer (callee side)
  async handleOffer(offerData, callerId, callerName) {
    console.log("[WebRTC] Handling offer from user:", callerId);
    this.targetUserId = callerId;
    this.remotePeerName = callerName;
    this.updateState("connecting", callerName);
    try {
      const stream = await this.getLocalStream();
      this.peerConnection = this.createPeerConnection();
      stream.getTracks().forEach((track) => {
        this.peerConnection.addTrack(track, stream);
      });
      const offer = {
        type: offerData.type,
        sdp: offerData.sdp
      };
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      await this.processPendingCandidates();
      const answer = await this.peerConnection.createAnswer();
      const optimizedAnswer = this.preferOpusCodec(answer);
      await this.peerConnection.setLocalDescription(optimizedAnswer);
      console.log("[WebRTC] Sending answer with optimized audio");
      await this.sendSignal(callerId, "answer", {
        type: optimizedAnswer.type,
        sdp: optimizedAnswer.sdp
      });
    } catch (error2) {
      console.error("[WebRTC] Failed to handle offer:", error2);
      this.endCall();
      throw error2;
    }
  }
  // Handle incoming answer (caller side)
  async handleAnswer(answerData) {
    console.log("[WebRTC] Handling answer");
    if (!this.peerConnection) {
      console.error("[WebRTC] No peer connection");
      return;
    }
    try {
      const answer = {
        type: answerData.type,
        sdp: answerData.sdp
      };
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      await this.processPendingCandidates();
    } catch (error2) {
      console.error("[WebRTC] Failed to handle answer:", error2);
    }
  }
  // Handle incoming ICE candidate
  async handleIceCandidate(candidateData) {
    console.log("[WebRTC] Handling ICE candidate");
    if (!this.peerConnection || !this.peerConnection.remoteDescription) {
      console.log("[WebRTC] Buffering ICE candidate until remote description is set");
      this.pendingCandidates.push(candidateData);
      return;
    }
    try {
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidateData));
    } catch (error2) {
      console.error("[WebRTC] Failed to add ICE candidate:", error2);
    }
  }
  // Process buffered ICE candidates
  async processPendingCandidates() {
    if (!this.peerConnection || !this.peerConnection.remoteDescription) {
      return;
    }
    console.log(`[WebRTC] Processing ${this.pendingCandidates.length} buffered candidates`);
    for (const candidate of this.pendingCandidates) {
      try {
        await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error2) {
        console.error("[WebRTC] Failed to add buffered ICE candidate:", error2);
      }
    }
    this.pendingCandidates = [];
  }
  // Play remote audio
  playRemoteAudio() {
    let audioElement = document.getElementById("remote-audio");
    if (!audioElement) {
      audioElement = document.createElement("audio");
      audioElement.id = "remote-audio";
      audioElement.autoplay = true;
      document.body.appendChild(audioElement);
    }
    if (this.remoteStream) {
      audioElement.srcObject = this.remoteStream;
      const speakerVolume = document.getElementById("speaker-volume");
      if (speakerVolume) {
        audioElement.volume = parseInt(speakerVolume.value) / 100;
      }
    }
  }
  // Handle ICE failure with reconnection attempt
  async handleIceFailure() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log("[WebRTC] Max reconnect attempts reached, ending call");
      this.cleanup();
      return;
    }
    this.reconnectAttempts++;
    console.log(`[WebRTC] Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
    if (this.peerConnection) {
      try {
        const offer = await this.peerConnection.createOffer({ iceRestart: true });
        const optimizedOffer = this.preferOpusCodec(offer);
        await this.peerConnection.setLocalDescription(optimizedOffer);
        if (this.targetUserId) {
          await this.sendSignal(this.targetUserId, "offer", {
            type: optimizedOffer.type,
            sdp: optimizedOffer.sdp,
            iceRestart: true
          });
        }
      } catch (error2) {
        console.error("[WebRTC] ICE restart failed:", error2);
      }
    }
  }
  // End call and cleanup
  endCall() {
    console.log("[WebRTC] Ending call");
    if (this.targetUserId) {
      this.sendSignal(this.targetUserId, "hangup", {});
    }
    this.cleanup();
  }
  // Handle remote hangup
  handleHangup() {
    console.log("[WebRTC] Remote party hung up");
    this.cleanup();
  }
  // Cleanup resources
  cleanup() {
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
      this.localStream = null;
    }
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
    const audioElement = document.getElementById("remote-audio");
    if (audioElement) {
      audioElement.remove();
    }
    this.targetUserId = null;
    this.remoteStream = null;
    this.pendingCandidates = [];
    this.reconnectAttempts = 0;
    this.updateState("idle");
  }
  // Mute/unmute local audio
  setMuted(muted) {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
      console.log("[WebRTC] Muted:", muted);
    }
  }
  // Set speaker volume
  setSpeakerVolume(volume) {
    const audioElement = document.getElementById("remote-audio");
    if (audioElement) {
      audioElement.volume = volume / 100;
    }
  }
  // Check if in call
  isInCall() {
    return this.peerConnection !== null && this.connectionState !== "idle";
  }
};
var webRTCManager = new WebRTCManager();
window.webRTCManager = webRTCManager;

// app/javascript/channels/push_notification_manager.ts
var PushNotificationManager = class {
  constructor() {
    this.swRegistration = null;
    this.isSubscribed = false;
  }
  async init() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      console.log("[PushNotification] Push messaging is not supported");
      return;
    }
    try {
      this.swRegistration = await navigator.serviceWorker.register("/service-worker.js");
      console.log("[PushNotification] Service Worker registered:", this.swRegistration);
      const subscription = await this.swRegistration.pushManager.getSubscription();
      this.isSubscribed = subscription !== null;
      if (this.isSubscribed) {
        console.log("[PushNotification] Already subscribed to push notifications");
      }
    } catch (error2) {
      console.error("[PushNotification] Service Worker registration failed:", error2);
    }
  }
  async requestPermission() {
    if (!("Notification" in window)) {
      console.log("[PushNotification] Notifications not supported");
      return false;
    }
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      console.log("[PushNotification] Permission granted");
      return true;
    } else {
      console.log("[PushNotification] Permission denied");
      return false;
    }
  }
  async subscribe() {
    if (!this.swRegistration) {
      console.log("[PushNotification] Service Worker not registered");
      return null;
    }
    const hasPermission = await this.requestPermission();
    if (!hasPermission) {
      return null;
    }
    try {
      const response = await fetch("/push/vapid_public_key");
      const { public_key } = await response.json();
      if (!public_key) {
        console.log("[PushNotification] No VAPID key available");
        return null;
      }
      const applicationServerKey = this.urlBase64ToUint8Array(public_key);
      const subscription = await this.swRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey
      });
      console.log("[PushNotification] Subscribed:", subscription);
      await this.sendSubscriptionToServer(subscription);
      this.isSubscribed = true;
      return subscription;
    } catch (error2) {
      console.error("[PushNotification] Failed to subscribe:", error2);
      return null;
    }
  }
  async unsubscribe() {
    if (!this.swRegistration) {
      return false;
    }
    try {
      const subscription = await this.swRegistration.pushManager.getSubscription();
      if (subscription) {
        await this.removeSubscriptionFromServer(subscription);
        await subscription.unsubscribe();
        console.log("[PushNotification] Unsubscribed");
      }
      this.isSubscribed = false;
      return true;
    } catch (error2) {
      console.error("[PushNotification] Failed to unsubscribe:", error2);
      return false;
    }
  }
  async sendSubscriptionToServer(subscription) {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "";
    await fetch("/push/subscribe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken
      },
      body: JSON.stringify({
        subscription: subscription.toJSON()
      })
    });
  }
  async removeSubscriptionFromServer(subscription) {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "";
    await fetch("/push/unsubscribe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken
      },
      body: JSON.stringify({
        endpoint: subscription.endpoint
      })
    });
  }
  urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
  getIsSubscribed() {
    return this.isSubscribed;
  }
  // Show a local notification (for testing)
  async showLocalNotification(title, options = {}) {
    if (!this.swRegistration) {
      return;
    }
    const defaultOptions2 = {
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      vibrate: [200, 100, 200],
      requireInteraction: true,
      ...options
    };
    await this.swRegistration.showNotification(title, defaultOptions2);
  }
};
var pushNotificationManager = new PushNotificationManager();
function initPushNotifications() {
  const userMeta = document.querySelector('meta[name="current-user-id"]');
  if (userMeta) {
    pushNotificationManager.init();
  }
}
window.pushNotificationManager = pushNotificationManager;
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPushNotifications);
} else {
  initPushNotifications();
}
document.addEventListener("turbo:load", initPushNotifications);

// app/javascript/drawing/transform.ts
var TransformManager = class {
  constructor() {
    this.transform = { offsetX: 0, offsetY: 0, scale: 1 };
    this.minScale = 0.1;
    this.maxScale = 20;
    this.isPanning = false;
    this.lastPanPoint = { x: 0, y: 0 };
    this.onChangeCallback = null;
    // Pinch zoom state
    this.initialPinchDistance = 0;
    this.initialPinchScale = 1;
  }
  getTransform() {
    return { ...this.transform };
  }
  setTransform(t) {
    this.transform = { ...t };
    this.notifyChange();
  }
  onChange(cb) {
    this.onChangeCallback = cb;
  }
  notifyChange() {
    if (this.onChangeCallback) this.onChangeCallback();
  }
  screenToCanvas(screenX, screenY) {
    return {
      x: (screenX - this.transform.offsetX) / this.transform.scale,
      y: (screenY - this.transform.offsetY) / this.transform.scale
    };
  }
  canvasToScreen(canvasX, canvasY) {
    return {
      x: canvasX * this.transform.scale + this.transform.offsetX,
      y: canvasY * this.transform.scale + this.transform.offsetY
    };
  }
  zoom(delta, centerX, centerY) {
    const factor = delta > 0 ? 0.9 : 1.1;
    const newScale = Math.max(this.minScale, Math.min(this.maxScale, this.transform.scale * factor));
    const scaleRatio = newScale / this.transform.scale;
    this.transform.offsetX = centerX - (centerX - this.transform.offsetX) * scaleRatio;
    this.transform.offsetY = centerY - (centerY - this.transform.offsetY) * scaleRatio;
    this.transform.scale = newScale;
    this.notifyChange();
  }
  zoomTo(scale, centerX, centerY) {
    const newScale = Math.max(this.minScale, Math.min(this.maxScale, scale));
    const scaleRatio = newScale / this.transform.scale;
    this.transform.offsetX = centerX - (centerX - this.transform.offsetX) * scaleRatio;
    this.transform.offsetY = centerY - (centerY - this.transform.offsetY) * scaleRatio;
    this.transform.scale = newScale;
    this.notifyChange();
  }
  startPan(screenX, screenY) {
    this.isPanning = true;
    this.lastPanPoint = { x: screenX, y: screenY };
  }
  movePan(screenX, screenY) {
    if (!this.isPanning) return;
    this.transform.offsetX += screenX - this.lastPanPoint.x;
    this.transform.offsetY += screenY - this.lastPanPoint.y;
    this.lastPanPoint = { x: screenX, y: screenY };
    this.notifyChange();
  }
  endPan() {
    this.isPanning = false;
  }
  getIsPanning() {
    return this.isPanning;
  }
  startPinch(touch1, touch2) {
    this.initialPinchDistance = Math.hypot(touch2.x - touch1.x, touch2.y - touch1.y);
    this.initialPinchScale = this.transform.scale;
  }
  movePinch(touch1, touch2) {
    const distance = Math.hypot(touch2.x - touch1.x, touch2.y - touch1.y);
    const centerX = (touch1.x + touch2.x) / 2;
    const centerY = (touch1.y + touch2.y) / 2;
    const newScale = this.initialPinchScale * (distance / this.initialPinchDistance);
    this.zoomTo(newScale, centerX, centerY);
  }
  resetView(canvasWidth, canvasHeight) {
    this.transform = { offsetX: 0, offsetY: 0, scale: 1 };
    this.notifyChange();
  }
  fitToScreen(contentWidth, contentHeight, viewWidth, viewHeight) {
    const scaleX = viewWidth / contentWidth;
    const scaleY = viewHeight / contentHeight;
    const scale = Math.min(scaleX, scaleY, 1);
    this.transform.scale = scale;
    this.transform.offsetX = (viewWidth - contentWidth * scale) / 2;
    this.transform.offsetY = (viewHeight - contentHeight * scale) / 2;
    this.notifyChange();
  }
  getScalePercent() {
    return Math.round(this.transform.scale * 100);
  }
};

// app/javascript/drawing/layer_manager.ts
var LayerManager = class {
  constructor(width, height) {
    this.layers = [];
    this.activeLayerId = "";
    this.onChangeCallback = null;
    this.canvasWidth = width;
    this.canvasHeight = height;
    this.addLayer("Background");
  }
  onChange(cb) {
    this.onChangeCallback = cb;
  }
  notifyChange() {
    if (this.onChangeCallback) this.onChangeCallback();
  }
  generateId() {
    return "layer_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
  }
  getLayers() {
    return [...this.layers];
  }
  getActiveLayer() {
    return this.layers.find((l) => l.id === this.activeLayerId) || null;
  }
  getActiveLayerId() {
    return this.activeLayerId;
  }
  setActiveLayer(id) {
    if (this.layers.some((l) => l.id === id)) {
      this.activeLayerId = id;
      this.notifyChange();
    }
  }
  getLayerById(id) {
    return this.layers.find((l) => l.id === id) || null;
  }
  addLayer(name) {
    const id = this.generateId();
    const canvas = new OffscreenCanvas(this.canvasWidth, this.canvasHeight);
    const layer = {
      id,
      name: name || `Layer ${this.layers.length + 1}`,
      canvas,
      opacity: 1,
      blendMode: "source-over",
      visible: true,
      locked: false
    };
    this.layers.push(layer);
    this.activeLayerId = id;
    this.notifyChange();
    return layer;
  }
  removeLayer(id) {
    if (this.layers.length <= 1) return false;
    const index = this.layers.findIndex((l) => l.id === id);
    if (index === -1) return false;
    this.layers.splice(index, 1);
    if (this.activeLayerId === id) {
      this.activeLayerId = this.layers[Math.min(index, this.layers.length - 1)].id;
    }
    this.notifyChange();
    return true;
  }
  duplicateLayer(id) {
    const source = this.layers.find((l) => l.id === id);
    if (!source) return null;
    const newCanvas = new OffscreenCanvas(this.canvasWidth, this.canvasHeight);
    const ctx = newCanvas.getContext("2d");
    ctx.drawImage(source.canvas, 0, 0);
    const newLayer = {
      id: this.generateId(),
      name: source.name + " (copy)",
      canvas: newCanvas,
      opacity: source.opacity,
      blendMode: source.blendMode,
      visible: true,
      locked: false
    };
    const index = this.layers.findIndex((l) => l.id === id);
    this.layers.splice(index + 1, 0, newLayer);
    this.activeLayerId = newLayer.id;
    this.notifyChange();
    return newLayer;
  }
  moveLayer(id, direction) {
    const index = this.layers.findIndex((l) => l.id === id);
    if (index === -1) return false;
    const newIndex = direction === "up" ? index + 1 : index - 1;
    if (newIndex < 0 || newIndex >= this.layers.length) return false;
    const temp = this.layers[index];
    this.layers[index] = this.layers[newIndex];
    this.layers[newIndex] = temp;
    this.notifyChange();
    return true;
  }
  setLayerOpacity(id, opacity) {
    const layer = this.layers.find((l) => l.id === id);
    if (layer) {
      layer.opacity = Math.max(0, Math.min(1, opacity));
      this.notifyChange();
    }
  }
  setLayerBlendMode(id, mode) {
    const layer = this.layers.find((l) => l.id === id);
    if (layer) {
      layer.blendMode = mode;
      this.notifyChange();
    }
  }
  setLayerVisibility(id, visible) {
    const layer = this.layers.find((l) => l.id === id);
    if (layer) {
      layer.visible = visible;
      this.notifyChange();
    }
  }
  setLayerLocked(id, locked) {
    const layer = this.layers.find((l) => l.id === id);
    if (layer) {
      layer.locked = locked;
      this.notifyChange();
    }
  }
  renameLayer(id, name) {
    const layer = this.layers.find((l) => l.id === id);
    if (layer) {
      layer.name = name;
      this.notifyChange();
    }
  }
  clearLayer(id) {
    const layer = this.layers.find((l) => l.id === id);
    if (layer) {
      const ctx = layer.canvas.getContext("2d");
      ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
      this.notifyChange();
    }
  }
  getLayerSnapshot(id) {
    const layer = this.layers.find((l) => l.id === id);
    if (!layer) return null;
    const ctx = layer.canvas.getContext("2d");
    return ctx.getImageData(0, 0, this.canvasWidth, this.canvasHeight);
  }
  restoreLayerSnapshot(id, imageData) {
    const layer = this.layers.find((l) => l.id === id);
    if (!layer) return;
    const ctx = layer.canvas.getContext("2d");
    ctx.putImageData(imageData, 0, 0);
    this.notifyChange();
  }
  mergeDown(id) {
    const index = this.layers.findIndex((l) => l.id === id);
    if (index <= 0) return false;
    const upper = this.layers[index];
    const lower = this.layers[index - 1];
    const ctx = lower.canvas.getContext("2d");
    ctx.globalAlpha = upper.opacity;
    ctx.globalCompositeOperation = upper.blendMode;
    ctx.drawImage(upper.canvas, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    this.layers.splice(index, 1);
    this.activeLayerId = lower.id;
    this.notifyChange();
    return true;
  }
};

// app/javascript/drawing/canvas_engine.ts
var CanvasEngine = class {
  constructor(displayCanvas, layerManager, transformManager, width = 2048, height = 2048) {
    this.animFrameId = null;
    this.needsRender = true;
    this.activeStroke = null;
    this.activeStrokeOpacity = 1;
    this.activeStrokeLayerId = null;
    this.brushCursorPos = null;
    this.brushCursorSize = 12;
    this.brushCursorHardness = 0.8;
    this.brushCursorVisible = false;
    this.remoteOverlay = null;
    this.displayCanvas = displayCanvas;
    this.displayCtx = displayCanvas.getContext("2d");
    this.layerManager = layerManager;
    this.transformManager = transformManager;
    this.canvasWidth = width;
    this.canvasHeight = height;
    this.transformManager.onChange(() => this.requestRender());
    this.startRenderLoop();
  }
  getCanvasSize() {
    return { width: this.canvasWidth, height: this.canvasHeight };
  }
  requestRender() {
    this.needsRender = true;
  }
  startRenderLoop() {
    const loop = () => {
      if (this.needsRender) {
        this.render();
        this.needsRender = false;
      }
      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }
  render() {
    const ctx = this.displayCtx;
    const dw = this.displayCanvas.width;
    const dh = this.displayCanvas.height;
    const transform = this.transformManager.getTransform();
    ctx.clearRect(0, 0, dw, dh);
    this.drawCheckerboard(ctx, transform);
    ctx.save();
    ctx.translate(transform.offsetX, transform.offsetY);
    ctx.scale(transform.scale, transform.scale);
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 1 / transform.scale;
    ctx.strokeRect(0, 0, this.canvasWidth, this.canvasHeight);
    const layers = this.layerManager.getLayers();
    const activeLayerId = this.activeStrokeLayerId || this.layerManager.getActiveLayerId();
    for (const layer of layers) {
      if (!layer.visible || layer.opacity === 0) continue;
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blendMode;
      ctx.drawImage(layer.canvas, 0, 0);
      if (this.activeStroke && layer.id === activeLayerId) {
        ctx.globalAlpha = this.activeStrokeOpacity;
        ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(this.activeStroke, 0, 0);
      }
    }
    if (this.remoteOverlay) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(this.remoteOverlay, 0, 0);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();
    if (this.brushCursorVisible && this.brushCursorPos) {
      const screenPos = this.transformManager.canvasToScreen(this.brushCursorPos.x, this.brushCursorPos.y);
      const screenRadius = this.brushCursorSize / 2 * transform.scale;
      this.drawBrushCursor(ctx, screenPos.x, screenPos.y, screenRadius, this.brushCursorHardness);
    }
  }
  drawCheckerboard(ctx, transform) {
    const size = 16;
    const startScreen = this.transformManager.canvasToScreen(0, 0);
    const endScreen = this.transformManager.canvasToScreen(this.canvasWidth, this.canvasHeight);
    ctx.save();
    ctx.beginPath();
    ctx.rect(
      Math.max(0, startScreen.x),
      Math.max(0, startScreen.y),
      Math.min(this.displayCanvas.width, endScreen.x) - Math.max(0, startScreen.x),
      Math.min(this.displayCanvas.height, endScreen.y) - Math.max(0, startScreen.y)
    );
    ctx.clip();
    const scaledSize = size * transform.scale;
    const startX = Math.floor(Math.max(0, startScreen.x) / scaledSize) * scaledSize;
    const startY = Math.floor(Math.max(0, startScreen.y) / scaledSize) * scaledSize;
    for (let y = startY; y < Math.min(this.displayCanvas.height, endScreen.y); y += scaledSize) {
      for (let x = startX; x < Math.min(this.displayCanvas.width, endScreen.x); x += scaledSize) {
        const col = Math.floor((x - startScreen.x) / scaledSize);
        const row = Math.floor((y - startScreen.y) / scaledSize);
        ctx.fillStyle = (col + row) % 2 === 0 ? "#ffffff" : "#e0e0e0";
        ctx.fillRect(x, y, scaledSize, scaledSize);
      }
    }
    ctx.restore();
  }
  setActiveStroke(canvas, opacity = 1, layerId = null) {
    this.activeStroke = canvas;
    this.activeStrokeOpacity = opacity;
    this.activeStrokeLayerId = layerId;
    this.requestRender();
  }
  setBrushCursor(x, y, size, hardness) {
    this.brushCursorPos = { x, y };
    this.brushCursorSize = size;
    this.brushCursorHardness = hardness;
    this.brushCursorVisible = true;
    this.requestRender();
  }
  hideBrushCursor() {
    this.brushCursorVisible = false;
    this.requestRender();
  }
  setRemoteOverlay(canvas) {
    this.remoteOverlay = canvas;
    this.requestRender();
  }
  drawBrushCursor(ctx, x, y, radius, hardness) {
    if (radius < 1) return;
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    if (hardness < 0.9 && radius > 5) {
      const innerRadius = radius * hardness;
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(x, y, innerRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  resizeDisplay(width, height) {
    this.displayCanvas.width = width;
    this.displayCanvas.height = height;
    this.requestRender();
  }
  getCompositeImage() {
    const canvas = document.createElement("canvas");
    canvas.width = this.canvasWidth;
    canvas.height = this.canvasHeight;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
    const layers = this.layerManager.getLayers();
    for (const layer of layers) {
      if (!layer.visible || layer.opacity === 0) continue;
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blendMode;
      ctx.drawImage(layer.canvas, 0, 0);
    }
    return canvas;
  }
  destroy() {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
  }
};

// app/javascript/drawing/brush_engine.ts
var BrushEngine = class {
  constructor() {
    this.strokeCanvas = null;
    this.strokeCtx = null;
    this.lastDabPos = null;
    this.currentPreset = "default";
    this.strokePoints = [];
    this.textureManager = null;
    this.customBrushBitmap = null;
    this.dabCanvas = new OffscreenCanvas(256, 256);
    this.dabCtx = this.dabCanvas.getContext("2d");
    this.noiseBuffer = new Float32Array(256 * 256);
    for (let i = 0; i < this.noiseBuffer.length; i++) {
      this.noiseBuffer[i] = Math.random();
    }
  }
  setTextureManager(manager) {
    this.textureManager = manager;
  }
  async setCustomBrush(dataURL) {
    if (this.customBrushBitmap) {
      this.customBrushBitmap.close();
      this.customBrushBitmap = null;
    }
    if (!dataURL) return;
    const response = await fetch(dataURL);
    const blob = await response.blob();
    this.customBrushBitmap = await createImageBitmap(blob);
  }
  getCustomBrushBitmap() {
    return this.customBrushBitmap;
  }
  setPreset(preset) {
    this.currentPreset = preset;
  }
  getPreset() {
    return this.currentPreset;
  }
  getStrokePoints() {
    return this.strokePoints;
  }
  beginStroke(canvasWidth, canvasHeight) {
    this.strokeCanvas = new OffscreenCanvas(canvasWidth, canvasHeight);
    this.strokeCtx = this.strokeCanvas.getContext("2d");
    this.lastDabPos = null;
    this.strokePoints = [];
  }
  addPoint(point, brush, color) {
    if (!this.strokeCtx) return;
    this.strokePoints.push({ x: point.x, y: point.y, pressure: point.pressure });
    const pressureSize = this.mapPressure(point.pressure, 0.3, 1) * brush.size;
    const pressureOpacity = this.mapPressure(point.pressure, 0.1, 1) * brush.flow;
    if (!this.lastDabPos) {
      this.renderDab(point.x, point.y, pressureSize, pressureOpacity, brush, color, point);
      this.lastDabPos = { x: point.x, y: point.y };
      return;
    }
    const dx = point.x - this.lastDabPos.x;
    const dy = point.y - this.lastDabPos.y;
    const distance = Math.hypot(dx, dy);
    const spacing = Math.max(1, pressureSize * brush.spacing);
    if (distance < spacing) return;
    const steps = Math.ceil(distance / spacing);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = this.lastDabPos.x + dx * t;
      const y = this.lastDabPos.y + dy * t;
      const jitterX = (Math.random() - 0.5) * brush.jitter * pressureSize;
      const jitterY = (Math.random() - 0.5) * brush.jitter * pressureSize;
      const sizeJitter = 1 + (Math.random() - 0.5) * brush.jitter * 0.5;
      const dabSize = pressureSize * sizeJitter;
      this.renderDab(x + jitterX, y + jitterY, dabSize, pressureOpacity, brush, color, point);
    }
    this.lastDabPos = { x: point.x, y: point.y };
  }
  endStroke(targetCtx, opacity, compositeOp) {
    if (!this.strokeCanvas) return;
    targetCtx.save();
    targetCtx.globalAlpha = opacity;
    targetCtx.globalCompositeOperation = compositeOp;
    targetCtx.drawImage(this.strokeCanvas, 0, 0);
    targetCtx.restore();
    this.strokeCanvas = null;
    this.strokeCtx = null;
    this.lastDabPos = null;
  }
  getStrokeCanvas() {
    return this.strokeCanvas;
  }
  renderDab(x, y, size, opacity, brush, color, point) {
    if (!this.strokeCtx) return;
    const radius = size / 2;
    if (radius < 0.5) return;
    if (this.customBrushBitmap && brush.customBrushImage) {
      this.renderCustomDab(x, y, size, opacity, brush, color);
      return;
    }
    const needsTexture = brush.textureType && brush.textureType !== "none" && brush.textureStrength > 0 && this.textureManager;
    if (needsTexture) {
      const dabSize = Math.ceil(size + 4);
      if (this.dabCanvas.width < dabSize || this.dabCanvas.height < dabSize) {
        this.dabCanvas = new OffscreenCanvas(dabSize, dabSize);
        this.dabCtx = this.dabCanvas.getContext("2d");
      }
      this.dabCtx.clearRect(0, 0, dabSize, dabSize);
      const localCenter = dabSize / 2;
      this.renderDabShape(this.dabCtx, localCenter, localCenter, radius, opacity, brush, color, point);
      this.applyTexture(this.dabCtx, dabSize, dabSize, brush, x, y);
      this.strokeCtx.drawImage(this.dabCanvas, 0, 0, dabSize, dabSize, x - dabSize / 2, y - dabSize / 2, dabSize, dabSize);
    } else {
      this.renderDabShape(this.strokeCtx, x, y, radius, opacity, brush, color, point);
    }
  }
  renderDabShape(ctx, x, y, radius, opacity, brush, color, point) {
    switch (this.currentPreset) {
      case "watercolor":
        this.renderWatercolorDab(ctx, x, y, radius, opacity, brush, color);
        break;
      case "calligraphy":
        this.renderCalligraphyDab(ctx, x, y, radius, opacity, brush, color, point);
        break;
      case "crayon":
        this.renderCrayonDab(ctx, x, y, radius, opacity, brush, color);
        break;
      default:
        this.renderDefaultDab(ctx, x, y, radius, opacity, brush, color);
        break;
    }
  }
  renderCustomDab(x, y, size, opacity, _brush, color) {
    if (!this.strokeCtx || !this.customBrushBitmap) return;
    const dabSize = Math.ceil(size + 4);
    if (this.dabCanvas.width < dabSize || this.dabCanvas.height < dabSize) {
      this.dabCanvas = new OffscreenCanvas(dabSize, dabSize);
      this.dabCtx = this.dabCanvas.getContext("2d");
    }
    this.dabCtx.clearRect(0, 0, dabSize, dabSize);
    this.dabCtx.drawImage(this.customBrushBitmap, 0, 0, dabSize, dabSize);
    this.dabCtx.globalCompositeOperation = "source-in";
    this.dabCtx.fillStyle = color;
    this.dabCtx.globalAlpha = opacity;
    this.dabCtx.fillRect(0, 0, dabSize, dabSize);
    this.dabCtx.globalCompositeOperation = "source-over";
    this.dabCtx.globalAlpha = 1;
    this.strokeCtx.drawImage(this.dabCanvas, 0, 0, dabSize, dabSize, x - dabSize / 2, y - dabSize / 2, dabSize, dabSize);
  }
  applyTexture(ctx, width, height, brush, worldX, worldY) {
    if (!this.textureManager || !brush.textureType || brush.textureType === "none") return;
    const texture = this.textureManager.getTexture(brush.textureType);
    if (!texture) return;
    const strength = brush.textureStrength;
    const tempCanvas = new OffscreenCanvas(width, height);
    const tempCtx = tempCanvas.getContext("2d");
    const texW = texture.width;
    const texH = texture.height;
    const offsetX = (worldX % texW + texW) % texW;
    const offsetY = (worldY % texH + texH) % texH;
    for (let ty = -1; ty <= 1; ty++) {
      for (let tx = -1; tx <= 1; tx++) {
        tempCtx.drawImage(texture, tx * texW - offsetX, ty * texH - offsetY);
      }
    }
    if (strength < 1) {
      const origData = ctx.getImageData(0, 0, width, height);
      const texData = tempCtx.getImageData(0, 0, width, height);
      for (let i = 0; i < origData.data.length; i += 4) {
        const texLum = texData.data[i] / 255;
        const alphaFactor = 1 - strength * (1 - texLum);
        origData.data[i + 3] = Math.round(origData.data[i + 3] * alphaFactor);
      }
      ctx.putImageData(origData, 0, 0);
    } else {
      const origData = ctx.getImageData(0, 0, width, height);
      const texData = tempCtx.getImageData(0, 0, width, height);
      for (let i = 0; i < origData.data.length; i += 4) {
        const texLum = texData.data[i] / 255;
        origData.data[i + 3] = Math.round(origData.data[i + 3] * texLum);
      }
      ctx.putImageData(origData, 0, 0);
    }
  }
  renderDefaultDab(ctx, x, y, radius, opacity, brush, color) {
    ctx.save();
    if (brush.hardness >= 0.95) {
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      const innerRadius = brush.hardness;
      gradient.addColorStop(0, color);
      gradient.addColorStop(innerRadius, color);
      gradient.addColorStop(1, this.colorWithAlpha(color, 0));
      ctx.globalAlpha = opacity;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  renderWatercolorDab(ctx, x, y, radius, opacity, _brush, color) {
    ctx.save();
    const wobbleRadius = radius * (0.85 + Math.random() * 0.3);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, wobbleRadius);
    const baseOpacity = opacity * (0.3 + Math.random() * 0.4);
    gradient.addColorStop(0, this.colorWithAlpha(color, 0.6));
    gradient.addColorStop(0.4, this.colorWithAlpha(color, 0.4));
    gradient.addColorStop(0.7, this.colorWithAlpha(color, 0.2));
    gradient.addColorStop(1, this.colorWithAlpha(color, 0));
    ctx.globalAlpha = baseOpacity;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    const segments = 12;
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2;
      const noiseIdx = Math.floor((x + y + i * 37) % 256);
      const noise = this.noiseBuffer[noiseIdx * 256 % this.noiseBuffer.length];
      const r = wobbleRadius * (0.9 + noise * 0.2);
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  renderCalligraphyDab(ctx, x, y, radius, opacity, _brush, color, point) {
    ctx.save();
    const tiltX = point?.tiltX || 0;
    const tiltY = point?.tiltY || 0;
    const angle = Math.atan2(tiltY, tiltX || 1);
    const tiltMagnitude = Math.min(1, Math.hypot(tiltX, tiltY) / 45);
    const scaleX = 1;
    const scaleY = 0.3 + (1 - tiltMagnitude) * 0.7;
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 4);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * scaleX, radius * scaleY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  renderCrayonDab(ctx, x, y, radius, opacity, _brush, color) {
    ctx.save();
    ctx.globalAlpha = opacity * 0.8;
    const dotCount = Math.max(5, Math.floor(radius * radius * 0.3));
    ctx.fillStyle = color;
    for (let i = 0; i < dotCount; i++) {
      const noiseIdx = Math.floor((x * 7 + y * 13 + i * 31) % this.noiseBuffer.length);
      const n1 = this.noiseBuffer[noiseIdx];
      const n2 = this.noiseBuffer[(noiseIdx + 1) % this.noiseBuffer.length];
      const angle = n1 * Math.PI * 2;
      const dist = n2 * radius;
      const px = x + Math.cos(angle) * dist;
      const py = y + Math.sin(angle) * dist;
      if (this.noiseBuffer[(noiseIdx + 2) % this.noiseBuffer.length] > 0.6) continue;
      const dotRadius = 0.5 + n1 * 1.5;
      ctx.beginPath();
      ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  mapPressure(pressure, min, max) {
    return min + (max - min) * Math.max(0, Math.min(1, pressure));
  }
  colorWithAlpha(color, alpha) {
    if (color.startsWith("#")) {
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      return `rgba(${r},${g},${b},${alpha})`;
    }
    return color;
  }
  // Create eraser-style rendering
  renderEraserDab(ctx, x, y, size, pressure, hardness) {
    const radius = size / 2 * this.mapPressure(pressure, 0.3, 1);
    if (radius < 0.5) return;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = this.mapPressure(pressure, 0.1, 1);
    if (hardness >= 0.95) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, "rgba(0,0,0,1)");
      gradient.addColorStop(hardness, "rgba(0,0,0,1)");
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
};

// app/javascript/drawing/stabilizer.ts
var Stabilizer = class {
  constructor() {
    this.level = 2;
    this.queue = [];
    this.queueSizes = {
      0: 1,
      1: 3,
      2: 6,
      3: 12
    };
  }
  setLevel(level) {
    this.level = level;
    this.queue = [];
  }
  getLevel() {
    return this.level;
  }
  reset() {
    this.queue = [];
  }
  process(point) {
    if (this.level === 0) return point;
    this.queue.push(point);
    const maxSize = this.queueSizes[this.level];
    if (this.queue.length > maxSize) {
      this.queue.shift();
    }
    if (this.queue.length < 2) return point;
    const smoothed = this.movingAverage();
    if (this.queue.length >= 4 && this.level >= 2) {
      return this.catmullRomInterpolate(smoothed);
    }
    return smoothed;
  }
  movingAverage() {
    const len = this.queue.length;
    let totalWeight = 0;
    let x = 0, y = 0, pressure = 0;
    for (let i = 0; i < len; i++) {
      const weight = (i + 1) / len;
      x += this.queue[i].x * weight;
      y += this.queue[i].y * weight;
      pressure += this.queue[i].pressure * weight;
      totalWeight += weight;
    }
    const last = this.queue[len - 1];
    return {
      x: x / totalWeight,
      y: y / totalWeight,
      pressure: pressure / totalWeight,
      tiltX: last.tiltX,
      tiltY: last.tiltY,
      timestamp: last.timestamp
    };
  }
  catmullRomInterpolate(current) {
    const len = this.queue.length;
    if (len < 4) return current;
    const p0 = this.queue[len - 4];
    const p1 = this.queue[len - 3];
    const p2 = this.queue[len - 2];
    const p3 = this.queue[len - 1];
    const t = 0.5;
    const t2 = t * t;
    const t3 = t2 * t;
    const x = 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
    const y = 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
    const blend = this.level === 3 ? 0.7 : 0.4;
    return {
      x: current.x * (1 - blend) + x * blend,
      y: current.y * (1 - blend) + y * blend,
      pressure: current.pressure,
      tiltX: current.tiltX,
      tiltY: current.tiltY,
      timestamp: current.timestamp
    };
  }
};

// app/javascript/drawing/history_manager.ts
var HistoryManager = class {
  constructor() {
    this.undoStack = [];
    this.redoStack = [];
    this.maxSize = 100;
    this.onChangeCallback = null;
  }
  onChange(cb) {
    this.onChangeCallback = cb;
  }
  notifyChange() {
    if (this.onChangeCallback) this.onChangeCallback();
  }
  push(command) {
    this.undoStack.push(command);
    this.redoStack = [];
    if (this.undoStack.length > this.maxSize) {
      this.undoStack.shift();
    }
    this.notifyChange();
  }
  undo() {
    const command = this.undoStack.pop();
    if (!command) return false;
    command.undo();
    this.redoStack.push(command);
    this.notifyChange();
    return true;
  }
  redo() {
    const command = this.redoStack.pop();
    if (!command) return false;
    command.redo();
    this.undoStack.push(command);
    this.notifyChange();
    return true;
  }
  canUndo() {
    return this.undoStack.length > 0;
  }
  canRedo() {
    return this.redoStack.length > 0;
  }
  getUndoCount() {
    return this.undoStack.length;
  }
  getRedoCount() {
    return this.redoStack.length;
  }
  clear() {
    this.undoStack = [];
    this.redoStack = [];
    this.notifyChange();
  }
};

// app/javascript/drawing/symmetry.ts
var SymmetryEngine = class {
  constructor() {
    this.mode = "none";
  }
  setMode(mode) {
    this.mode = mode;
  }
  getMode() {
    return this.mode;
  }
  transform(point, canvasWidth, canvasHeight) {
    if (this.mode === "none") return [point];
    const centerX = canvasWidth / 2;
    const centerY = canvasHeight / 2;
    const relX = point.x - centerX;
    const relY = point.y - centerY;
    switch (this.mode) {
      case "2-axis":
        return this.axis2(point, relX, relY, centerX, centerY);
      case "4-axis":
        return this.axis4(point, relX, relY, centerX, centerY);
      case "6-axis":
        return this.axisN(point, relX, relY, centerX, centerY, 6);
      case "8-axis":
        return this.axisN(point, relX, relY, centerX, centerY, 8);
      case "radial":
        return this.axisN(point, relX, relY, centerX, centerY, 12);
      default:
        return [point];
    }
  }
  axis2(point, relX, relY, cx, cy) {
    return [
      point,
      { ...point, x: cx - relX, y: point.y }
      // Horizontal mirror
    ];
  }
  axis4(point, relX, relY, cx, cy) {
    return [
      point,
      { ...point, x: cx - relX, y: point.y },
      // Horizontal mirror
      { ...point, x: point.x, y: cy - relY },
      // Vertical mirror
      { ...point, x: cx - relX, y: cy - relY }
      // Both axes mirror
    ];
  }
  axisN(point, relX, relY, cx, cy, n) {
    const points = [];
    const angleStep = Math.PI * 2 / n;
    const baseAngle = Math.atan2(relY, relX);
    const dist = Math.hypot(relX, relY);
    for (let i = 0; i < n; i++) {
      const angle = baseAngle + angleStep * i;
      points.push({
        ...point,
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist
      });
    }
    return points;
  }
};

// app/javascript/drawing/shape_detector.ts
var ShapeDetector = class {
  constructor() {
    this.enabled = true;
    this.confidenceThreshold = 0.7;
  }
  setEnabled(enabled) {
    this.enabled = enabled;
  }
  isEnabled() {
    return this.enabled;
  }
  detect(points) {
    if (!this.enabled || points.length < 5) return null;
    const candidates = [];
    const lineResult = this.detectLine(points);
    if (lineResult) candidates.push(lineResult);
    const circleResult = this.detectCircle(points);
    if (circleResult) candidates.push(circleResult);
    const rectResult = this.detectRectangle(points);
    if (rectResult) candidates.push(rectResult);
    const triResult = this.detectTriangle(points);
    if (triResult) candidates.push(triResult);
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.confidence - a.confidence);
    return candidates[0].confidence >= this.confidenceThreshold ? candidates[0] : null;
  }
  detectLine(points) {
    const first = points[0];
    const last = points[points.length - 1];
    const lineLen = Math.hypot(last.x - first.x, last.y - first.y);
    if (lineLen < 20) return null;
    let totalDeviation = 0;
    for (const p of points) {
      const d = this.pointToLineDistance(p, first, last);
      totalDeviation += d;
    }
    const avgDeviation = totalDeviation / points.length;
    const confidence = Math.max(0, 1 - avgDeviation / (lineLen * 0.1));
    if (confidence < this.confidenceThreshold) return null;
    return {
      type: "line",
      points: [{ x: first.x, y: first.y }, { x: last.x, y: last.y }],
      confidence
    };
  }
  detectCircle(points) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of points) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const avgRadius = points.reduce((sum, p) => sum + Math.hypot(p.x - cx, p.y - cy), 0) / points.length;
    if (avgRadius < 10) return null;
    const first = points[0];
    const last = points[points.length - 1];
    const closedness = Math.hypot(last.x - first.x, last.y - first.y) / avgRadius;
    if (closedness > 0.5) return null;
    let totalDeviation = 0;
    for (const p of points) {
      const dist = Math.hypot(p.x - cx, p.y - cy);
      totalDeviation += Math.abs(dist - avgRadius);
    }
    const avgDeviation = totalDeviation / points.length;
    const confidence = Math.max(0, 1 - avgDeviation / (avgRadius * 0.15));
    if (confidence < this.confidenceThreshold) return null;
    const width = maxX - minX;
    const height = maxY - minY;
    const aspectRatio = Math.min(width, height) / Math.max(width, height);
    if (aspectRatio < 0.7) return null;
    return {
      type: "circle",
      points: [{ x: cx, y: cy }, { x: cx + avgRadius, y: cy }],
      confidence: confidence * aspectRatio
    };
  }
  detectRectangle(points) {
    const first = points[0];
    const last = points[points.length - 1];
    const totalLen = this.pathLength(points);
    const closedness = Math.hypot(last.x - first.x, last.y - first.y) / totalLen;
    if (closedness > 0.15) return null;
    const corners = this.findCorners(points);
    if (corners.length < 4 || corners.length > 6) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of points) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    const width = maxX - minX;
    const height = maxY - minY;
    if (width < 15 || height < 15) return null;
    let totalDeviation = 0;
    for (const p of points) {
      const dLeft = Math.abs(p.x - minX);
      const dRight = Math.abs(p.x - maxX);
      const dTop = Math.abs(p.y - minY);
      const dBottom = Math.abs(p.y - maxY);
      const minDist = Math.min(dLeft, dRight, dTop, dBottom);
      totalDeviation += minDist;
    }
    const avgDeviation = totalDeviation / points.length;
    const confidence = Math.max(0, 1 - avgDeviation / (Math.min(width, height) * 0.2));
    if (confidence < this.confidenceThreshold) return null;
    return {
      type: "rectangle",
      points: [
        { x: minX, y: minY },
        { x: maxX, y: minY },
        { x: maxX, y: maxY },
        { x: minX, y: maxY }
      ],
      confidence
    };
  }
  detectTriangle(points) {
    const first = points[0];
    const last = points[points.length - 1];
    const totalLen = this.pathLength(points);
    const closedness = Math.hypot(last.x - first.x, last.y - first.y) / totalLen;
    if (closedness > 0.15) return null;
    const corners = this.findCorners(points);
    if (corners.length < 3 || corners.length > 4) return null;
    const triPoints = corners.slice(0, 3).map((i) => ({ x: points[i].x, y: points[i].y }));
    const area = Math.abs(
      (triPoints[1].x - triPoints[0].x) * (triPoints[2].y - triPoints[0].y) - (triPoints[2].x - triPoints[0].x) * (triPoints[1].y - triPoints[0].y)
    ) / 2;
    if (area < 200) return null;
    return {
      type: "triangle",
      points: triPoints,
      confidence: 0.75
    };
  }
  findCorners(points) {
    const corners = [0];
    const windowSize = Math.max(5, Math.floor(points.length / 10));
    for (let i = windowSize; i < points.length - windowSize; i++) {
      const prev = points[i - windowSize];
      const curr = points[i];
      const next = points[i + windowSize];
      const angle = this.angleBetween(prev, curr, next);
      if (angle < Math.PI * 0.65) {
        if (corners.length === 0 || i - corners[corners.length - 1] > windowSize) {
          corners.push(i);
        }
      }
    }
    corners.push(points.length - 1);
    return corners;
  }
  angleBetween(a, b, c) {
    const ba = { x: a.x - b.x, y: a.y - b.y };
    const bc = { x: c.x - b.x, y: c.y - b.y };
    const dot = ba.x * bc.x + ba.y * bc.y;
    const magBA = Math.hypot(ba.x, ba.y);
    const magBC = Math.hypot(bc.x, bc.y);
    if (magBA === 0 || magBC === 0) return Math.PI;
    return Math.acos(Math.max(-1, Math.min(1, dot / (magBA * magBC))));
  }
  pointToLineDistance(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }
  pathLength(points) {
    let len = 0;
    for (let i = 1; i < points.length; i++) {
      len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    }
    return len;
  }
};

// app/javascript/drawing/selection.ts
var SelectionManager = class {
  constructor() {
    this.selection = null;
    this.mode = "rectangle";
    this.isSelecting = false;
    this.isDragging = false;
    this.isResizing = false;
    this.startPoint = null;
    this.dragOffset = { x: 0, y: 0 };
    this.selectionCanvas = null;
    this.onChangeCallback = null;
  }
  setMode(mode) {
    this.mode = mode;
  }
  getMode() {
    return this.mode;
  }
  getSelection() {
    return this.selection ? { ...this.selection } : null;
  }
  onChange(cb) {
    this.onChangeCallback = cb;
  }
  notifyChange() {
    if (this.onChangeCallback) this.onChangeCallback();
  }
  startSelection(point) {
    if (this.selection && this.isPointInSelection(point.x, point.y)) {
      this.isDragging = true;
      this.dragOffset = {
        x: point.x - this.selection.x,
        y: point.y - this.selection.y
      };
      return;
    }
    this.isSelecting = true;
    this.startPoint = { x: point.x, y: point.y };
    this.selection = { x: point.x, y: point.y, width: 0, height: 0, rotation: 0 };
  }
  updateSelection(point) {
    if (this.isDragging && this.selection) {
      this.selection.x = point.x - this.dragOffset.x;
      this.selection.y = point.y - this.dragOffset.y;
      this.notifyChange();
      return;
    }
    if (!this.isSelecting || !this.startPoint) return;
    this.selection = {
      x: Math.min(this.startPoint.x, point.x),
      y: Math.min(this.startPoint.y, point.y),
      width: Math.abs(point.x - this.startPoint.x),
      height: Math.abs(point.y - this.startPoint.y),
      rotation: 0
    };
    this.notifyChange();
  }
  endSelection() {
    this.isSelecting = false;
    this.isDragging = false;
    this.startPoint = null;
    if (this.selection && (this.selection.width < 3 || this.selection.height < 3)) {
      this.selection = null;
    }
    this.notifyChange();
  }
  clearSelection() {
    this.selection = null;
    this.selectionCanvas = null;
    this.notifyChange();
  }
  cutSelection(layerManager, historyManager) {
    if (!this.selection) return;
    const layer = layerManager.getActiveLayer();
    if (!layer) return;
    const snapshot = layerManager.getLayerSnapshot(layer.id);
    const ctx = layer.canvas.getContext("2d");
    const { x, y, width, height } = this.selection;
    this.selectionCanvas = new OffscreenCanvas(width, height);
    const selCtx = this.selectionCanvas.getContext("2d");
    selCtx.drawImage(layer.canvas, x, y, width, height, 0, 0, width, height);
    ctx.clearRect(x, y, width, height);
    const layerId = layer.id;
    const newSnapshot = layerManager.getLayerSnapshot(layerId);
    historyManager.push({
      type: "cut",
      undo: () => layerManager.restoreLayerSnapshot(layerId, snapshot),
      redo: () => layerManager.restoreLayerSnapshot(layerId, newSnapshot)
    });
    this.notifyChange();
  }
  pasteSelection(layerManager, canvasEngine, historyManager) {
    if (!this.selectionCanvas || !this.selection) return;
    const layer = layerManager.getActiveLayer();
    if (!layer) return;
    const snapshot = layerManager.getLayerSnapshot(layer.id);
    const ctx = layer.canvas.getContext("2d");
    ctx.drawImage(this.selectionCanvas, this.selection.x, this.selection.y);
    const layerId = layer.id;
    const newSnapshot = layerManager.getLayerSnapshot(layerId);
    historyManager.push({
      type: "paste",
      undo: () => layerManager.restoreLayerSnapshot(layerId, snapshot),
      redo: () => layerManager.restoreLayerSnapshot(layerId, newSnapshot)
    });
    canvasEngine.requestRender();
  }
  isPointInSelection(x, y) {
    if (!this.selection) return false;
    const s = this.selection;
    return x >= s.x && x <= s.x + s.width && y >= s.y && y <= s.y + s.height;
  }
  drawSelectionOverlay(ctx, transform) {
    if (!this.selection) return;
    const s = this.selection;
    ctx.save();
    ctx.translate(transform.offsetX, transform.offsetY);
    ctx.scale(transform.scale, transform.scale);
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1 / transform.scale;
    ctx.strokeRect(s.x, s.y, s.width, s.height);
    ctx.setLineDash([6, 4]);
    ctx.lineDashOffset = 5;
    ctx.strokeStyle = "#fff";
    ctx.strokeRect(s.x, s.y, s.width, s.height);
    const handleSize = 6 / transform.scale;
    ctx.setLineDash([]);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1 / transform.scale;
    const handles = [
      [s.x, s.y],
      [s.x + s.width / 2, s.y],
      [s.x + s.width, s.y],
      [s.x, s.y + s.height / 2],
      [s.x + s.width, s.y + s.height / 2],
      [s.x, s.y + s.height],
      [s.x + s.width / 2, s.y + s.height],
      [s.x + s.width, s.y + s.height]
    ];
    for (const [hx, hy] of handles) {
      ctx.fillRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
      ctx.strokeRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
    }
    ctx.restore();
  }
};

// app/javascript/drawing/export_manager.ts
var ExportManager = class {
  constructor(canvasEngine, layerManager) {
    this.canvasEngine = canvasEngine;
    this.layerManager = layerManager;
  }
  exportPNG(filename) {
    const compositeCanvas = this.canvasEngine.getCompositeImage();
    compositeCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename || `drawing-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  }
  exportPNGBlob() {
    return new Promise((resolve, reject) => {
      const compositeCanvas = this.canvasEngine.getCompositeImage();
      compositeCanvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to create PNG blob"));
      }, "image/png");
    });
  }
  exportSVG() {
    const { width, height } = this.canvasEngine.getCanvasSize();
    const compositeCanvas = this.canvasEngine.getCompositeImage();
    const dataURL = compositeCanvas.toDataURL("image/png");
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <image width="${width}" height="${height}" xlink:href="${dataURL}"/>
</svg>`;
    return svg;
  }
  downloadSVG(filename) {
    const svgContent = this.exportSVG();
    const blob = new Blob([svgContent], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || `drawing-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }
  getDataURL(format = "png", quality = 0.92) {
    const compositeCanvas = this.canvasEngine.getCompositeImage();
    return compositeCanvas.toDataURL(`image/${format}`, quality);
  }
};

// app/javascript/drawing/color_picker.ts
var ColorPicker = class {
  constructor(container) {
    this.hue = 0;
    this.saturation = 1;
    this.value = 1;
    this.recentColors = [];
    this.maxRecent = 12;
    this.onChangeCallback = null;
    this.wheelCanvas = null;
    this.svCanvas = null;
    this.isDraggingWheel = false;
    this.isDraggingSV = false;
    this.container = container;
    this.render();
  }
  onChange(cb) {
    this.onChangeCallback = cb;
  }
  getColor() {
    return this.hsvToHex(this.hue, this.saturation, this.value);
  }
  setColor(hex) {
    const hsv = this.hexToHsv(hex);
    this.hue = hsv.h;
    this.saturation = hsv.s;
    this.value = hsv.v;
    this.updateUI();
  }
  addToRecent(color) {
    this.recentColors = [color, ...this.recentColors.filter((c) => c !== color)].slice(0, this.maxRecent);
    this.renderRecentColors();
  }
  render() {
    this.container.innerHTML = `
      <div class="color-picker-widget" style="width: 200px; padding: 8px;">
        <div style="position: relative; width: 180px; height: 180px; margin: 0 auto 8px;">
          <canvas class="cp-wheel" width="180" height="180" style="position: absolute; top: 0; left: 0; cursor: crosshair;"></canvas>
        </div>
        <div style="position: relative; width: 180px; height: 120px; margin: 0 auto 8px;">
          <canvas class="cp-sv" width="180" height="120" style="cursor: crosshair; border-radius: 4px;"></canvas>
        </div>
        <div class="cp-preview" style="width: 100%; height: 24px; border-radius: 4px; margin-bottom: 8px; border: 1px solid #555;"></div>
        <div class="cp-hex-input" style="margin-bottom: 8px;">
          <input type="text" class="cp-hex" style="width: 100%; background: #333; color: #fff; border: 1px solid #555; border-radius: 4px; padding: 4px 8px; font-family: monospace; font-size: 12px;" value="#ff0000">
        </div>
        <div class="cp-recent" style="display: flex; flex-wrap: wrap; gap: 4px;"></div>
      </div>
    `;
    this.wheelCanvas = this.container.querySelector(".cp-wheel");
    this.svCanvas = this.container.querySelector(".cp-sv");
    this.drawWheel();
    this.drawSV();
    this.updateUI();
    this.bindEvents();
  }
  drawWheel() {
    if (!this.wheelCanvas) return;
    const ctx = this.wheelCanvas.getContext("2d");
    const size = 180;
    const cx = size / 2;
    const cy = size / 2;
    const outerR = 85;
    const innerR = 65;
    ctx.clearRect(0, 0, size, size);
    for (let angle = 0; angle < 360; angle++) {
      const startAngle = (angle - 1) * Math.PI / 180;
      const endAngle = (angle + 1) * Math.PI / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, startAngle, endAngle);
      ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = `hsl(${angle}, 100%, 50%)`;
      ctx.fill();
    }
    const hueAngle = (this.hue - 90) * Math.PI / 180;
    const indicatorR = (outerR + innerR) / 2;
    const ix = cx + Math.cos(hueAngle) * indicatorR;
    const iy = cy + Math.sin(hueAngle) * indicatorR;
    ctx.beginPath();
    ctx.arc(ix, iy, 6, 0, Math.PI * 2);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ix, iy, 5, 0, Math.PI * 2);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  drawSV() {
    if (!this.svCanvas) return;
    const ctx = this.svCanvas.getContext("2d");
    const width = 180;
    const height = 120;
    const hueColor = this.hsvToHex(this.hue, 1, 1);
    const gradH = ctx.createLinearGradient(0, 0, width, 0);
    gradH.addColorStop(0, "#ffffff");
    gradH.addColorStop(1, hueColor);
    ctx.fillStyle = gradH;
    ctx.fillRect(0, 0, width, height);
    const gradV = ctx.createLinearGradient(0, 0, 0, height);
    gradV.addColorStop(0, "rgba(0,0,0,0)");
    gradV.addColorStop(1, "#000000");
    ctx.fillStyle = gradV;
    ctx.fillRect(0, 0, width, height);
    const sx = this.saturation * width;
    const sy = (1 - this.value) * height;
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  updateUI() {
    this.drawWheel();
    this.drawSV();
    const color = this.getColor();
    const preview = this.container.querySelector(".cp-preview");
    if (preview) preview.style.backgroundColor = color;
    const hexInput = this.container.querySelector(".cp-hex");
    if (hexInput) hexInput.value = color;
  }
  bindEvents() {
    if (this.wheelCanvas) {
      this.wheelCanvas.addEventListener("pointerdown", (e) => {
        const rect = this.wheelCanvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        if (this.isOnWheel(x, y)) {
          this.isDraggingWheel = true;
          this.updateHueFromPos(x, y);
          this.wheelCanvas.setPointerCapture(e.pointerId);
        }
      });
      this.wheelCanvas.addEventListener("pointermove", (e) => {
        if (!this.isDraggingWheel) return;
        const rect = this.wheelCanvas.getBoundingClientRect();
        this.updateHueFromPos(e.clientX - rect.left, e.clientY - rect.top);
      });
      this.wheelCanvas.addEventListener("pointerup", () => {
        this.isDraggingWheel = false;
        this.addToRecent(this.getColor());
      });
    }
    if (this.svCanvas) {
      this.svCanvas.addEventListener("pointerdown", (e) => {
        this.isDraggingSV = true;
        const rect = this.svCanvas.getBoundingClientRect();
        this.updateSVFromPos(e.clientX - rect.left, e.clientY - rect.top);
        this.svCanvas.setPointerCapture(e.pointerId);
      });
      this.svCanvas.addEventListener("pointermove", (e) => {
        if (!this.isDraggingSV) return;
        const rect = this.svCanvas.getBoundingClientRect();
        this.updateSVFromPos(e.clientX - rect.left, e.clientY - rect.top);
      });
      this.svCanvas.addEventListener("pointerup", () => {
        this.isDraggingSV = false;
        this.addToRecent(this.getColor());
      });
    }
    const hexInput = this.container.querySelector(".cp-hex");
    if (hexInput) {
      hexInput.addEventListener("change", () => {
        const val = hexInput.value.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(val)) {
          this.setColor(val);
          this.notifyChange();
        }
      });
    }
  }
  isOnWheel(x, y) {
    const cx = 90, cy = 90;
    const dist = Math.hypot(x - cx, y - cy);
    return dist >= 65 && dist <= 85;
  }
  updateHueFromPos(x, y) {
    const cx = 90, cy = 90;
    const angle = Math.atan2(y - cy, x - cx);
    this.hue = (angle * 180 / Math.PI + 90 + 360) % 360;
    this.updateUI();
    this.notifyChange();
  }
  updateSVFromPos(x, y) {
    this.saturation = Math.max(0, Math.min(1, x / 180));
    this.value = Math.max(0, Math.min(1, 1 - y / 120));
    this.updateUI();
    this.notifyChange();
  }
  notifyChange() {
    if (this.onChangeCallback) {
      this.onChangeCallback(this.getColor());
    }
  }
  renderRecentColors() {
    const container = this.container.querySelector(".cp-recent");
    if (!container) return;
    container.innerHTML = "";
    for (const color of this.recentColors) {
      const swatch = document.createElement("div");
      swatch.style.cssText = `width: 18px; height: 18px; background: ${color}; border-radius: 3px; cursor: pointer; border: 1px solid #555;`;
      swatch.addEventListener("click", () => {
        this.setColor(color);
        this.notifyChange();
      });
      container.appendChild(swatch);
    }
  }
  hsvToHex(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(h / 60 % 2 - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) {
      r = c;
      g = x;
    } else if (h < 120) {
      r = x;
      g = c;
    } else if (h < 180) {
      g = c;
      b = x;
    } else if (h < 240) {
      g = x;
      b = c;
    } else if (h < 300) {
      r = x;
      b = c;
    } else {
      r = c;
      b = x;
    }
    const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }
  hexToHsv(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = 60 * ((g - b) / d % 6);
      else if (max === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    const s = max === 0 ? 0 : d / max;
    return { h, s, v: max };
  }
};

// app/javascript/drawing/brush_presets.ts
var BRUSH_PRESETS = [
  {
    type: "default",
    name: "\uAE30\uBCF8",
    icon: "\u25CF",
    settings: {
      size: 12,
      hardness: 0.8,
      flow: 1,
      opacity: 0.8,
      spacing: 0.15,
      jitter: 0
    }
  },
  {
    type: "pencil",
    name: "\uC5F0\uD544",
    icon: "\u270F",
    settings: {
      size: 3,
      hardness: 1,
      flow: 0.6,
      opacity: 0.9,
      spacing: 0.05,
      jitter: 0.15
    }
  },
  {
    type: "pen",
    name: "\uD39C",
    icon: "\u{1F58A}",
    settings: {
      size: 4,
      hardness: 1,
      flow: 1,
      opacity: 1,
      spacing: 0.1,
      smoothing: 3,
      jitter: 0
    }
  },
  {
    type: "marker",
    name: "\uB9C8\uCEE4",
    icon: "\u{1F58D}",
    settings: {
      size: 20,
      hardness: 0.3,
      flow: 0.5,
      opacity: 0.6,
      spacing: 0.1,
      jitter: 0
    }
  },
  {
    type: "airbrush",
    name: "\uC5D0\uC5B4\uBE0C\uB7EC\uC2DC",
    icon: "\u{1F4A8}",
    settings: {
      size: 40,
      hardness: 0.1,
      flow: 0.15,
      opacity: 0.7,
      spacing: 0.05,
      jitter: 0
    }
  },
  {
    type: "watercolor",
    name: "\uC218\uCC44\uD654",
    icon: "\u{1F4A7}",
    settings: {
      size: 30,
      hardness: 0.2,
      flow: 0.4,
      opacity: 0.6,
      spacing: 0.08,
      jitter: 0.3
    }
  },
  {
    type: "calligraphy",
    name: "\uCE98\uB9AC\uADF8\uB798\uD53C",
    icon: "\u2712",
    settings: {
      size: 12,
      hardness: 0.9,
      flow: 1,
      opacity: 1,
      spacing: 0.08,
      jitter: 0
    }
  },
  {
    type: "crayon",
    name: "\uD06C\uB808\uC6A9",
    icon: "\u{1F58D}",
    settings: {
      size: 15,
      hardness: 0.7,
      flow: 0.7,
      opacity: 0.85,
      spacing: 0.1,
      jitter: 0.4
    }
  }
];
function getPreset(type) {
  return BRUSH_PRESETS.find((p) => p.type === type) || BRUSH_PRESETS[0];
}
function applyPreset(currentSettings, preset) {
  return { ...currentSettings, ...preset.settings };
}

// app/javascript/drawing/toolbar_ui.ts
var ToolbarUI = class {
  constructor(toolbarEl, layerPanelEl, propertiesBarEl, callbacks, initialSettings) {
    this.activeTool = "brush";
    this.activePreset = "default";
    this.isMobile = false;
    this.mobileLayerPanelOpen = false;
    this.mobilePropertiesOpen = false;
    this.savedPresets = [];
    this.hasCustomBrush = false;
    this.toolbarEl = toolbarEl;
    this.layerPanelEl = layerPanelEl;
    this.propertiesBarEl = propertiesBarEl;
    this.callbacks = callbacks;
    this.brushSettings = { ...initialSettings };
    this.isMobile = window.innerWidth < 768;
    this.renderToolbar();
    this.renderPropertiesBar();
    this.setupMobileLayout();
    window.addEventListener("resize", () => {
      const wasMobile = this.isMobile;
      this.isMobile = window.innerWidth < 768;
      if (wasMobile !== this.isMobile) {
        this.setupMobileLayout();
        this.renderToolbar();
        this.renderPropertiesBar();
      }
    });
  }
  setupMobileLayout() {
    if (this.isMobile) {
      this.toolbarEl.classList.remove("w-12", "border-r", "flex-shrink-0");
      this.toolbarEl.classList.add(
        "fixed",
        "bottom-16",
        "left-1/2",
        "-translate-x-1/2",
        "z-50",
        "rounded-2xl",
        "shadow-2xl",
        "px-2",
        "py-1"
      );
      const rightPanel = this.layerPanelEl.closest(".w-52");
      if (rightPanel) {
        rightPanel.classList.add("hidden");
        rightPanel.classList.add("mobile-panel-hidden");
      }
      this.propertiesBarEl.classList.add("hidden");
      this.propertiesBarEl.classList.add("mobile-properties-hidden");
    } else {
      this.toolbarEl.classList.add("w-12", "border-r", "flex-shrink-0");
      this.toolbarEl.classList.remove(
        "fixed",
        "bottom-16",
        "left-1/2",
        "-translate-x-1/2",
        "z-50",
        "rounded-2xl",
        "shadow-2xl",
        "px-2",
        "py-1"
      );
      const rightPanel = this.layerPanelEl.closest(".w-52");
      if (rightPanel) {
        rightPanel.classList.remove("hidden", "mobile-panel-hidden");
      }
      this.propertiesBarEl.classList.remove("hidden", "mobile-properties-hidden");
    }
  }
  toggleMobileLayerPanel() {
    this.mobileLayerPanelOpen = !this.mobileLayerPanelOpen;
    const rightPanel = this.layerPanelEl.closest(".w-52");
    if (rightPanel) {
      if (this.mobileLayerPanelOpen) {
        rightPanel.classList.remove("hidden");
        rightPanel.classList.add("fixed", "right-0", "top-12", "bottom-0", "z-50", "shadow-2xl");
      } else {
        rightPanel.classList.add("hidden");
        rightPanel.classList.remove("fixed", "right-0", "top-12", "bottom-0", "z-50", "shadow-2xl");
      }
    }
  }
  toggleMobileProperties() {
    this.mobilePropertiesOpen = !this.mobilePropertiesOpen;
    if (this.mobilePropertiesOpen) {
      this.propertiesBarEl.classList.remove("hidden");
      this.propertiesBarEl.classList.add(
        "fixed",
        "bottom-28",
        "left-4",
        "right-4",
        "z-50",
        "rounded-xl",
        "shadow-2xl",
        "border",
        "border-gray-700"
      );
    } else {
      this.propertiesBarEl.classList.add("hidden");
      this.propertiesBarEl.classList.remove(
        "fixed",
        "bottom-28",
        "left-4",
        "right-4",
        "z-50",
        "rounded-xl",
        "shadow-2xl",
        "border",
        "border-gray-700"
      );
    }
  }
  setActivePreset(preset) {
    this.activePreset = preset;
    this.updatePresetHighlight();
  }
  setActiveTool(tool) {
    this.activeTool = tool;
    this.updateToolbarHighlight();
    this.renderPropertiesBar();
  }
  updateSavedPresets(presets) {
    this.savedPresets = presets;
    this.renderPropertiesBar();
  }
  setCustomBrushActive(active) {
    this.hasCustomBrush = active;
    this.renderPropertiesBar();
  }
  updateBrushSettings(settings) {
    this.brushSettings = { ...settings };
    this.renderPropertiesBar();
  }
  updateLayerPanel(layers, activeId) {
    this.layerPanelEl.innerHTML = `
      <div class="p-2 border-b border-gray-700 flex items-center justify-between">
        <span class="text-xs text-gray-400 font-medium uppercase tracking-wider">Layers</span>
        <div class="flex space-x-1">
          <button class="layer-add p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white" title="Add Layer">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
          </button>
          <button class="layer-dup p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white" title="Duplicate">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
          </button>
          <button class="layer-del p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-red-400" title="Delete">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
      <div class="layer-list flex-1 overflow-y-auto p-1 space-y-1">
        ${[...layers].reverse().map((l) => `
          <div class="layer-item flex items-center space-x-2 px-2 py-1.5 rounded cursor-pointer ${l.id === activeId ? "bg-blue-600/30 border border-blue-500/50" : "hover:bg-gray-700/50"}" data-layer-id="${l.id}">
            <button class="layer-vis p-0.5 rounded ${l.visible ? "text-white" : "text-gray-600"}" data-layer-id="${l.id}" title="Toggle Visibility">
              <svg class="w-3.5 h-3.5" fill="${l.visible ? "currentColor" : "none"}" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
            </button>
            <span class="text-xs text-gray-300 flex-1 truncate">${l.name}</span>
            <span class="text-xs text-gray-500">${Math.round(l.opacity * 100)}%</span>
          </div>
        `).join("")}
      </div>
      <div class="p-2 border-t border-gray-700 flex items-center justify-between">
        <button class="layer-up p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white" title="Move Up">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"/></svg>
        </button>
        <button class="layer-down p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white" title="Move Down">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
        </button>
        <button class="layer-merge p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white" title="Merge Down">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 13l-5 5m0 0l-5-5m5 5V6"/></svg>
        </button>
        <button class="layer-clear p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white" title="Clear Layer">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>
    `;
    this.bindLayerEvents();
  }
  updateHistoryButtons(canUndo, canRedo) {
    const undoBtn = this.toolbarEl.querySelector(".tool-undo");
    const redoBtn = this.toolbarEl.querySelector(".tool-redo");
    if (undoBtn) undoBtn.disabled = !canUndo;
    if (redoBtn) redoBtn.disabled = !canRedo;
  }
  updateZoomLevel(percent) {
    const zoomLabel = document.getElementById("zoom-level");
    if (zoomLabel) zoomLabel.textContent = `${percent}%`;
  }
  renderToolbar() {
    const tools = [
      { type: "brush", icon: "M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z", title: "Brush (B)" },
      { type: "eraser", icon: "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16", title: "Eraser (E)" },
      { type: "shape", icon: "M4 5a1 1 0 011-1h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5z", title: "Shape (S)" },
      { type: "fill", icon: "M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01", title: "Fill (G)" },
      { type: "eyedropper", icon: "M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01", title: "Eyedropper (I)" },
      { type: "select", icon: "M4 5a1 1 0 011-1h2M4 13v2m0-6v2m16-2v2m0 4v2M15 4h2a1 1 0 011 1m-6-1h2m-8 16h2m4 0h2a1 1 0 001-1m-6 1v0a1 1 0 01-1-1m-4 0H5a1 1 0 01-1-1", title: "Select (M)" },
      { type: "pan", icon: "M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4", title: "Pan (Space)" }
    ];
    if (this.isMobile) {
      this.toolbarEl.innerHTML = `
        <div class="flex items-center space-x-1">
          ${tools.map((t) => `
            <button class="tool-btn p-2 rounded-lg transition-colors ${t.type === this.activeTool ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white hover:bg-gray-700"}" data-tool="${t.type}" title="${t.title}">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${t.icon}"/></svg>
            </button>
          `).join("")}
          <div class="border-l border-gray-700 h-6 mx-1"></div>
          <button class="tool-undo p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700 transition-colors" title="Undo">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a5 5 0 015 5v2M3 10l6 6m-6-6l6-6"/></svg>
          </button>
          <button class="tool-redo p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700 transition-colors" title="Redo">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 10H11a5 5 0 00-5 5v2m15-7l-6 6m6-6l-6-6"/></svg>
          </button>
          <div class="border-l border-gray-700 h-6 mx-1"></div>
          <button class="mobile-layers-toggle p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700 transition-colors" title="Layers">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>
          </button>
          <button class="mobile-props-toggle p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700 transition-colors" title="Settings">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"/></svg>
          </button>
        </div>
      `;
    } else {
      this.toolbarEl.innerHTML = `
        <div class="flex flex-col items-center py-2 space-y-1">
          ${tools.map((t) => `
            <button class="tool-btn p-2 rounded-lg transition-colors ${t.type === this.activeTool ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white hover:bg-gray-700"}" data-tool="${t.type}" title="${t.title}">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${t.icon}"/></svg>
            </button>
          `).join("")}
          <div class="border-t border-gray-700 w-8 my-2"></div>
          <button class="tool-undo p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700 transition-colors" title="Undo (Ctrl+Z)">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a5 5 0 015 5v2M3 10l6 6m-6-6l6-6"/></svg>
          </button>
          <button class="tool-redo p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700 transition-colors" title="Redo (Ctrl+Shift+Z)">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 10H11a5 5 0 00-5 5v2m15-7l-6 6m6-6l-6-6"/></svg>
          </button>
        </div>
      `;
    }
    this.bindToolbarEvents();
  }
  updatePresetHighlight() {
    const buttons = this.toolbarEl.querySelectorAll(".preset-btn");
    buttons.forEach((btn) => {
      const preset = btn.getAttribute("data-preset");
      if (preset === this.activePreset) {
        btn.classList.add("bg-purple-600", "text-white");
        btn.classList.remove("text-gray-400", "hover:text-white", "hover:bg-gray-700");
      } else {
        btn.classList.remove("bg-purple-600", "text-white");
        btn.classList.add("text-gray-400", "hover:text-white", "hover:bg-gray-700");
      }
    });
  }
  renderPropertiesBar() {
    const bs = this.brushSettings;
    const smoothLabels = ["Off", "Low", "Med", "High"];
    const presetRow = `
      <div class="flex items-center space-x-1 px-2 py-1 border-b border-gray-700 overflow-x-auto">
        ${BRUSH_PRESETS.map((p) => `
          <button class="preset-btn-prop flex-shrink-0 px-2 py-0.5 rounded text-xs transition-colors ${p.type === this.activePreset ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white hover:bg-gray-700"}" data-preset="${p.type}" title="${p.name}">
            ${p.name}
          </button>
        `).join("")}
        <div class="border-l border-gray-600 h-4 mx-1 flex-shrink-0"></div>
        <button class="save-preset-btn flex-shrink-0 px-2 py-0.5 rounded text-xs text-green-400 hover:text-green-300 hover:bg-gray-700" title="\uD604\uC7AC \uC124\uC815 \uC800\uC7A5">
          + \uC800\uC7A5
        </button>
      </div>
    `;
    const savedPresetRow = this.savedPresets.length > 0 ? `
      <div class="flex items-center space-x-1 px-2 py-1 border-b border-gray-700 overflow-x-auto">
        <span class="text-gray-500 text-xs flex-shrink-0">MY:</span>
        ${this.savedPresets.map((p) => `
          <button class="saved-preset-btn flex-shrink-0 px-2 py-0.5 rounded text-xs transition-colors text-gray-400 hover:text-white hover:bg-gray-700" data-preset-id="${p.id}" title="${p.name}">
            ${p.name}
          </button>
        `).join("")}
      </div>
    ` : "";
    const textureType = bs.textureType || "none";
    const textureStrength = bs.textureStrength ?? 0.5;
    this.propertiesBarEl.innerHTML = `
      ${presetRow}
      ${savedPresetRow}
      <div class="flex items-center space-x-4 px-4 py-2 text-sm ${this.isMobile ? "flex-wrap gap-2" : ""}">
        <div class="flex items-center space-x-2">
          <span class="text-gray-400 text-xs">Size:</span>
          <input type="range" class="prop-size w-20 h-1 accent-blue-500" min="1" max="200" value="${bs.size}">
          <span class="prop-size-val text-white text-xs w-8">${bs.size}px</span>
        </div>
        <div class="flex items-center space-x-2">
          <span class="text-gray-400 text-xs">Opacity:</span>
          <input type="range" class="prop-opacity w-16 h-1 accent-blue-500" min="0" max="100" value="${Math.round(bs.opacity * 100)}">
          <span class="prop-opacity-val text-white text-xs w-8">${Math.round(bs.opacity * 100)}%</span>
        </div>
        <div class="flex items-center space-x-2">
          <span class="text-gray-400 text-xs">Flow:</span>
          <input type="range" class="prop-flow w-16 h-1 accent-blue-500" min="1" max="100" value="${Math.round(bs.flow * 100)}">
          <span class="prop-flow-val text-white text-xs w-8">${Math.round(bs.flow * 100)}%</span>
        </div>
        <div class="flex items-center space-x-2">
          <span class="text-gray-400 text-xs">Hardness:</span>
          <input type="range" class="prop-hardness w-16 h-1 accent-blue-500" min="0" max="100" value="${Math.round(bs.hardness * 100)}">
          <span class="prop-hardness-val text-white text-xs w-8">${Math.round(bs.hardness * 100)}%</span>
        </div>
        <div class="flex items-center space-x-2">
          <span class="text-gray-400 text-xs">Smooth:</span>
          <select class="prop-smoothing bg-gray-700 text-white text-xs rounded px-1 py-0.5 border border-gray-600">
            ${smoothLabels.map((label, i) => `<option value="${i}" ${bs.smoothing === i ? "selected" : ""}>${label}</option>`).join("")}
          </select>
        </div>
        <div class="flex items-center space-x-2">
          <span class="text-gray-400 text-xs">Symmetry:</span>
          <select class="prop-symmetry bg-gray-700 text-white text-xs rounded px-1 py-0.5 border border-gray-600">
            <option value="none" ${bs.symmetry === "none" ? "selected" : ""}>None</option>
            <option value="2-axis" ${bs.symmetry === "2-axis" ? "selected" : ""}>2-Axis</option>
            <option value="4-axis" ${bs.symmetry === "4-axis" ? "selected" : ""}>4-Axis</option>
            <option value="6-axis" ${bs.symmetry === "6-axis" ? "selected" : ""}>6-Axis</option>
            <option value="8-axis" ${bs.symmetry === "8-axis" ? "selected" : ""}>8-Axis</option>
            <option value="radial" ${bs.symmetry === "radial" ? "selected" : ""}>Radial</option>
          </select>
        </div>
        <div class="flex items-center space-x-2">
          <span class="text-gray-400 text-xs">Texture:</span>
          <select class="prop-texture bg-gray-700 text-white text-xs rounded px-1 py-0.5 border border-gray-600">
            <option value="none" ${textureType === "none" ? "selected" : ""}>\uC5C6\uC74C</option>
            <option value="paper-grain" ${textureType === "paper-grain" ? "selected" : ""}>\uC885\uC774\uACB0</option>
            <option value="canvas-weave" ${textureType === "canvas-weave" ? "selected" : ""}>\uCE94\uBC84\uC2A4</option>
            <option value="noise" ${textureType === "noise" ? "selected" : ""}>\uB178\uC774\uC988</option>
            <option value="halftone" ${textureType === "halftone" ? "selected" : ""}>\uD558\uD504\uD1A4</option>
          </select>
        </div>
        ${textureType !== "none" ? `
        <div class="flex items-center space-x-2">
          <span class="text-gray-400 text-xs">\uAC15\uB3C4:</span>
          <input type="range" class="prop-tex-strength w-16 h-1 accent-blue-500" min="0" max="100" value="${Math.round(textureStrength * 100)}">
          <span class="prop-tex-strength-val text-white text-xs w-8">${Math.round(textureStrength * 100)}%</span>
        </div>
        ` : ""}
        <div class="flex items-center space-x-2">
          <button class="prop-custom-brush px-2 py-1 text-xs rounded transition-colors ${this.hasCustomBrush ? "bg-orange-600 text-white" : "bg-gray-700 hover:bg-gray-600 text-gray-300"}" title="\uCEE4\uC2A4\uD140 \uBE0C\uB7EC\uC2DC \uD3B8\uC9D1">
            ${this.hasCustomBrush ? "\u2726 \uCEE4\uC2A4\uD140" : "\u2726 \uCEE4\uC2A4\uD140"}
          </button>
        </div>
        <div class="flex items-center space-x-2 ml-auto">
          <button class="prop-export-png px-2 py-1 bg-gray-700 hover:bg-gray-600 text-white text-xs rounded">PNG</button>
          <button class="prop-export-svg px-2 py-1 bg-gray-700 hover:bg-gray-600 text-white text-xs rounded">SVG</button>
        </div>
      </div>
    `;
    this.bindPropertiesEvents();
  }
  updateToolbarHighlight() {
    const buttons = this.toolbarEl.querySelectorAll(".tool-btn");
    buttons.forEach((btn) => {
      const tool = btn.getAttribute("data-tool");
      if (tool === this.activeTool) {
        btn.classList.add("bg-blue-600", "text-white");
        btn.classList.remove("text-gray-400", "hover:text-white", "hover:bg-gray-700");
      } else {
        btn.classList.remove("bg-blue-600", "text-white");
        btn.classList.add("text-gray-400", "hover:text-white", "hover:bg-gray-700");
      }
    });
  }
  bindToolbarEvents() {
    this.toolbarEl.querySelectorAll(".tool-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tool = btn.getAttribute("data-tool");
        this.activeTool = tool;
        this.updateToolbarHighlight();
        this.callbacks.onToolChange(tool);
        if (!this.isMobile) this.renderPropertiesBar();
      });
    });
    this.toolbarEl.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.getAttribute("data-preset");
        this.activePreset = preset;
        this.updatePresetHighlight();
        this.callbacks.onPresetChange(preset);
      });
    });
    this.toolbarEl.querySelector(".tool-undo")?.addEventListener("click", () => this.callbacks.onUndo());
    this.toolbarEl.querySelector(".tool-redo")?.addEventListener("click", () => this.callbacks.onRedo());
    this.toolbarEl.querySelector(".mobile-layers-toggle")?.addEventListener("click", () => this.toggleMobileLayerPanel());
    this.toolbarEl.querySelector(".mobile-props-toggle")?.addEventListener("click", () => this.toggleMobileProperties());
  }
  bindPropertiesEvents() {
    const sizeInput = this.propertiesBarEl.querySelector(".prop-size");
    const opacityInput = this.propertiesBarEl.querySelector(".prop-opacity");
    const flowInput = this.propertiesBarEl.querySelector(".prop-flow");
    const hardnessInput = this.propertiesBarEl.querySelector(".prop-hardness");
    const smoothingSelect = this.propertiesBarEl.querySelector(".prop-smoothing");
    const symmetrySelect = this.propertiesBarEl.querySelector(".prop-symmetry");
    if (sizeInput) {
      sizeInput.addEventListener("input", () => {
        const val = parseInt(sizeInput.value);
        this.brushSettings.size = val;
        this.propertiesBarEl.querySelector(".prop-size-val").textContent = `${val}px`;
        this.callbacks.onBrushSettingsChange({ size: val });
      });
    }
    if (opacityInput) {
      opacityInput.addEventListener("input", () => {
        const val = parseInt(opacityInput.value) / 100;
        this.brushSettings.opacity = val;
        this.propertiesBarEl.querySelector(".prop-opacity-val").textContent = `${Math.round(val * 100)}%`;
        this.callbacks.onBrushSettingsChange({ opacity: val });
      });
    }
    if (flowInput) {
      flowInput.addEventListener("input", () => {
        const val = parseInt(flowInput.value) / 100;
        this.brushSettings.flow = val;
        this.propertiesBarEl.querySelector(".prop-flow-val").textContent = `${Math.round(val * 100)}%`;
        this.callbacks.onBrushSettingsChange({ flow: val });
      });
    }
    if (hardnessInput) {
      hardnessInput.addEventListener("input", () => {
        const val = parseInt(hardnessInput.value) / 100;
        this.brushSettings.hardness = val;
        this.propertiesBarEl.querySelector(".prop-hardness-val").textContent = `${Math.round(val * 100)}%`;
        this.callbacks.onBrushSettingsChange({ hardness: val });
      });
    }
    if (smoothingSelect) {
      smoothingSelect.addEventListener("change", () => {
        const val = parseInt(smoothingSelect.value);
        this.brushSettings.smoothing = val;
        this.callbacks.onSmoothingChange(val);
      });
    }
    if (symmetrySelect) {
      symmetrySelect.addEventListener("change", () => {
        const val = symmetrySelect.value;
        this.brushSettings.symmetry = val;
        this.callbacks.onSymmetryChange(val);
      });
    }
    this.propertiesBarEl.querySelector(".prop-export-png")?.addEventListener("click", () => this.callbacks.onExportPNG());
    this.propertiesBarEl.querySelector(".prop-export-svg")?.addEventListener("click", () => this.callbacks.onExportSVG());
    const textureSelect = this.propertiesBarEl.querySelector(".prop-texture");
    if (textureSelect) {
      textureSelect.addEventListener("change", () => {
        const val = textureSelect.value;
        this.brushSettings.textureType = val;
        this.callbacks.onTextureChange(val);
        this.renderPropertiesBar();
      });
    }
    const texStrength = this.propertiesBarEl.querySelector(".prop-tex-strength");
    if (texStrength) {
      texStrength.addEventListener("input", () => {
        const val = parseInt(texStrength.value) / 100;
        this.brushSettings.textureStrength = val;
        this.propertiesBarEl.querySelector(".prop-tex-strength-val").textContent = `${Math.round(val * 100)}%`;
        this.callbacks.onTextureStrengthChange(val);
      });
    }
    this.propertiesBarEl.querySelector(".prop-custom-brush")?.addEventListener("click", () => {
      this.callbacks.onCustomBrushEdit();
    });
    this.propertiesBarEl.querySelector(".save-preset-btn")?.addEventListener("click", () => {
      this.callbacks.onSavePreset();
    });
    this.propertiesBarEl.querySelectorAll(".saved-preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-preset-id");
        this.callbacks.onLoadPreset(id);
      });
      btn.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        const id = btn.getAttribute("data-preset-id");
        this.showPresetContextMenu(e, id);
      });
      let longPressTimer = null;
      btn.addEventListener("touchstart", (e) => {
        const id = btn.getAttribute("data-preset-id");
        longPressTimer = setTimeout(() => {
          e.preventDefault();
          const touch = e.touches[0];
          this.showPresetContextMenu({ clientX: touch.clientX, clientY: touch.clientY }, id);
        }, 600);
      });
      btn.addEventListener("touchend", () => {
        if (longPressTimer) clearTimeout(longPressTimer);
      });
      btn.addEventListener("touchmove", () => {
        if (longPressTimer) clearTimeout(longPressTimer);
      });
    });
    this.propertiesBarEl.querySelectorAll(".preset-btn-prop").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.getAttribute("data-preset");
        this.activePreset = preset;
        this.callbacks.onPresetChange(preset);
        this.propertiesBarEl.querySelectorAll(".preset-btn-prop").forEach((b) => {
          if (b.getAttribute("data-preset") === preset) {
            b.classList.add("bg-purple-600", "text-white");
            b.classList.remove("text-gray-400", "hover:text-white", "hover:bg-gray-700");
          } else {
            b.classList.remove("bg-purple-600", "text-white");
            b.classList.add("text-gray-400", "hover:text-white", "hover:bg-gray-700");
          }
        });
      });
    });
  }
  showPresetContextMenu(e, presetId) {
    document.querySelectorAll(".preset-context-menu").forEach((el) => el.remove());
    const menu = document.createElement("div");
    menu.className = "preset-context-menu fixed z-[200] bg-gray-800 border border-gray-600 rounded-lg shadow-xl py-1 min-w-[120px]";
    menu.style.left = `${e.clientX}px`;
    menu.style.top = `${e.clientY}px`;
    menu.innerHTML = `
      <button class="ctx-rename w-full text-left px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 hover:text-white">\uC774\uB984 \uBCC0\uACBD</button>
      <button class="ctx-delete w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-gray-700 hover:text-red-300">\uC0AD\uC81C</button>
    `;
    document.body.appendChild(menu);
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      menu.style.left = `${window.innerWidth - rect.width - 8}px`;
    }
    if (rect.bottom > window.innerHeight) {
      menu.style.top = `${window.innerHeight - rect.height - 8}px`;
    }
    menu.querySelector(".ctx-rename")?.addEventListener("click", () => {
      menu.remove();
      const preset = this.savedPresets.find((p) => p.id === presetId);
      if (preset) {
        const newName = prompt("\uC0C8 \uC774\uB984:", preset.name);
        if (newName && newName.trim()) {
          preset.name = newName.trim();
          this.callbacks.onDeletePreset(presetId);
        }
      }
    });
    menu.querySelector(".ctx-delete")?.addEventListener("click", () => {
      menu.remove();
      this.callbacks.onDeletePreset(presetId);
    });
    const closeMenu = (ev) => {
      if (!menu.contains(ev.target)) {
        menu.remove();
        document.removeEventListener("click", closeMenu);
        document.removeEventListener("touchstart", closeMenu);
      }
    };
    setTimeout(() => {
      document.addEventListener("click", closeMenu);
      document.addEventListener("touchstart", closeMenu);
    }, 0);
  }
  bindLayerEvents() {
    this.layerPanelEl.querySelectorAll(".layer-item").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest(".layer-vis")) return;
        const id = el.getAttribute("data-layer-id");
        this.callbacks.onSelectLayer(id);
      });
    });
    this.layerPanelEl.querySelectorAll(".layer-vis").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-layer-id");
        const isVisible = btn.classList.contains("text-white");
        this.callbacks.onLayerVisibility(id, !isVisible);
      });
    });
    this.layerPanelEl.querySelector(".layer-add")?.addEventListener("click", () => this.callbacks.onAddLayer());
    this.layerPanelEl.querySelector(".layer-del")?.addEventListener("click", () => this.callbacks.onRemoveLayer());
    this.layerPanelEl.querySelector(".layer-dup")?.addEventListener("click", () => this.callbacks.onDuplicateLayer());
    this.layerPanelEl.querySelector(".layer-up")?.addEventListener("click", () => this.callbacks.onMoveLayerUp());
    this.layerPanelEl.querySelector(".layer-down")?.addEventListener("click", () => this.callbacks.onMoveLayerDown());
    this.layerPanelEl.querySelector(".layer-merge")?.addEventListener("click", () => this.callbacks.onMergeDown());
    this.layerPanelEl.querySelector(".layer-clear")?.addEventListener("click", () => this.callbacks.onClearLayer());
  }
};

// app/javascript/drawing/tools.ts
var BrushTool = class {
  constructor() {
    this.type = "brush";
    this.isDrawing = false;
    this.layerSnapshot = null;
  }
  onPointerDown(point, ctx) {
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer || layer.locked) return;
    this.isDrawing = true;
    const { width, height } = ctx.canvasEngine.getCanvasSize();
    this.layerSnapshot = ctx.layerManager.getLayerSnapshot(layer.id);
    ctx.brushEngine.beginStroke(width, height);
    const smoothed = ctx.stabilizer.process(point);
    const symPoints = ctx.symmetryEngine.transform(smoothed, width, height);
    for (const sp of symPoints) {
      ctx.brushEngine.addPoint(sp, ctx.brushSettings, ctx.primaryColor);
    }
    ctx.canvasEngine.setActiveStroke(ctx.brushEngine.getStrokeCanvas(), ctx.brushSettings.opacity, layer.id);
    ctx.canvasEngine.hideBrushCursor();
  }
  onPointerMove(point, ctx) {
    if (!this.isDrawing) return;
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer) return;
    const smoothed = ctx.stabilizer.process(point);
    const { width, height } = ctx.canvasEngine.getCanvasSize();
    const symPoints = ctx.symmetryEngine.transform(smoothed, width, height);
    for (const sp of symPoints) {
      ctx.brushEngine.addPoint(sp, ctx.brushSettings, ctx.primaryColor);
    }
    ctx.canvasEngine.setActiveStroke(ctx.brushEngine.getStrokeCanvas(), ctx.brushSettings.opacity, layer.id);
  }
  onPointerUp(point, ctx) {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer) return;
    ctx.canvasEngine.setActiveStroke(null);
    const layerCtx = layer.canvas.getContext("2d");
    ctx.brushEngine.endStroke(layerCtx, ctx.brushSettings.opacity, "source-over");
    ctx.stabilizer.reset();
    if (this.layerSnapshot) {
      const snapshot = this.layerSnapshot;
      const layerId = layer.id;
      const newSnapshot = ctx.layerManager.getLayerSnapshot(layerId);
      ctx.historyManager.push({
        type: "stroke",
        undo: () => ctx.layerManager.restoreLayerSnapshot(layerId, snapshot),
        redo: () => ctx.layerManager.restoreLayerSnapshot(layerId, newSnapshot)
      });
      this.layerSnapshot = null;
    }
    ctx.canvasEngine.requestRender();
  }
};
var EraserTool = class {
  constructor() {
    this.type = "eraser";
    this.isDrawing = false;
    this.lastPoint = null;
    this.layerSnapshot = null;
  }
  onPointerDown(point, ctx) {
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer || layer.locked) return;
    this.isDrawing = true;
    this.lastPoint = point;
    this.layerSnapshot = ctx.layerManager.getLayerSnapshot(layer.id);
    const layerCtx = layer.canvas.getContext("2d");
    ctx.brushEngine.renderEraserDab(layerCtx, point.x, point.y, ctx.brushSettings.size, point.pressure, ctx.brushSettings.hardness);
    ctx.canvasEngine.requestRender();
  }
  onPointerMove(point, ctx) {
    if (!this.isDrawing) return;
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer) return;
    const layerCtx = layer.canvas.getContext("2d");
    const smoothed = ctx.stabilizer.process(point);
    if (this.lastPoint) {
      const dx = smoothed.x - this.lastPoint.x;
      const dy = smoothed.y - this.lastPoint.y;
      const dist = Math.hypot(dx, dy);
      const spacing = Math.max(1, ctx.brushSettings.size * ctx.brushSettings.spacing);
      const steps = Math.ceil(dist / spacing);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const x = this.lastPoint.x + dx * t;
        const y = this.lastPoint.y + dy * t;
        ctx.brushEngine.renderEraserDab(layerCtx, x, y, ctx.brushSettings.size, smoothed.pressure, ctx.brushSettings.hardness);
      }
    }
    this.lastPoint = smoothed;
    ctx.canvasEngine.requestRender();
  }
  onPointerUp(point, ctx) {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    this.lastPoint = null;
    ctx.stabilizer.reset();
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer || !this.layerSnapshot) return;
    const snapshot = this.layerSnapshot;
    const layerId = layer.id;
    const newSnapshot = ctx.layerManager.getLayerSnapshot(layerId);
    ctx.historyManager.push({
      type: "erase",
      undo: () => ctx.layerManager.restoreLayerSnapshot(layerId, snapshot),
      redo: () => ctx.layerManager.restoreLayerSnapshot(layerId, newSnapshot)
    });
    this.layerSnapshot = null;
  }
};
var EyedropperTool = class {
  constructor() {
    this.type = "eyedropper";
  }
  onPointerDown(point, ctx) {
    this.pickColor(point, ctx);
  }
  onPointerMove(point, ctx) {
    this.pickColor(point, ctx);
  }
  onPointerUp(_point, _ctx) {
  }
  pickColor(point, ctx) {
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer) return;
    const layerCtx = layer.canvas.getContext("2d");
    const pixel = layerCtx.getImageData(Math.floor(point.x), Math.floor(point.y), 1, 1).data;
    const hex = "#" + [pixel[0], pixel[1], pixel[2]].map((v) => v.toString(16).padStart(2, "0")).join("");
    if (ctx.onColorPicked) {
      ctx.onColorPicked(hex);
    }
  }
};
var FillTool = class {
  constructor() {
    this.type = "fill";
  }
  onPointerDown(point, ctx) {
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer || layer.locked) return;
    const { width, height } = ctx.canvasEngine.getCanvasSize();
    const layerCtx = layer.canvas.getContext("2d");
    const snapshot = ctx.layerManager.getLayerSnapshot(layer.id);
    this.floodFill(layerCtx, Math.floor(point.x), Math.floor(point.y), ctx.primaryColor, width, height);
    const layerId = layer.id;
    const newSnapshot = ctx.layerManager.getLayerSnapshot(layerId);
    ctx.historyManager.push({
      type: "fill",
      undo: () => ctx.layerManager.restoreLayerSnapshot(layerId, snapshot),
      redo: () => ctx.layerManager.restoreLayerSnapshot(layerId, newSnapshot)
    });
    ctx.canvasEngine.requestRender();
  }
  onPointerMove(_point, _ctx) {
  }
  onPointerUp(_point, _ctx) {
  }
  floodFill(ctx, startX, startY, fillColor, width, height) {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const targetIdx = (startY * width + startX) * 4;
    const targetR = data[targetIdx];
    const targetG = data[targetIdx + 1];
    const targetB = data[targetIdx + 2];
    const targetA = data[targetIdx + 3];
    const r = parseInt(fillColor.slice(1, 3), 16);
    const g = parseInt(fillColor.slice(3, 5), 16);
    const b = parseInt(fillColor.slice(5, 7), 16);
    if (targetR === r && targetG === g && targetB === b && targetA === 255) return;
    const tolerance = 32;
    const stack = [[startX, startY]];
    const visited = new Uint8Array(width * height);
    while (stack.length > 0) {
      const [x, y] = stack.pop();
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      const idx = y * width + x;
      if (visited[idx]) continue;
      const pixIdx = idx * 4;
      const dr = Math.abs(data[pixIdx] - targetR);
      const dg = Math.abs(data[pixIdx + 1] - targetG);
      const db = Math.abs(data[pixIdx + 2] - targetB);
      const da = Math.abs(data[pixIdx + 3] - targetA);
      if (dr + dg + db + da > tolerance) continue;
      visited[idx] = 1;
      data[pixIdx] = r;
      data[pixIdx + 1] = g;
      data[pixIdx + 2] = b;
      data[pixIdx + 3] = 255;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    ctx.putImageData(imageData, 0, 0);
  }
};
var ShapeTool = class {
  constructor() {
    this.type = "shape";
    this.startPoint = null;
    this.layerSnapshot = null;
  }
  onPointerDown(point, ctx) {
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer || layer.locked) return;
    this.startPoint = point;
    this.layerSnapshot = ctx.layerManager.getLayerSnapshot(layer.id);
  }
  onPointerMove(point, ctx) {
    if (!this.startPoint || !this.layerSnapshot) return;
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer) return;
    ctx.layerManager.restoreLayerSnapshot(layer.id, this.layerSnapshot);
    const layerCtx = layer.canvas.getContext("2d");
    this.drawShape(layerCtx, this.startPoint, point, ctx);
    ctx.canvasEngine.requestRender();
  }
  onPointerUp(point, ctx) {
    if (!this.startPoint) return;
    const layer = ctx.layerManager.getActiveLayer();
    if (!layer || !this.layerSnapshot) return;
    ctx.layerManager.restoreLayerSnapshot(layer.id, this.layerSnapshot);
    const layerCtx = layer.canvas.getContext("2d");
    this.drawShape(layerCtx, this.startPoint, point, ctx);
    const snapshot = this.layerSnapshot;
    const layerId = layer.id;
    const newSnapshot = ctx.layerManager.getLayerSnapshot(layerId);
    ctx.historyManager.push({
      type: "shape",
      undo: () => ctx.layerManager.restoreLayerSnapshot(layerId, snapshot),
      redo: () => ctx.layerManager.restoreLayerSnapshot(layerId, newSnapshot)
    });
    this.startPoint = null;
    this.layerSnapshot = null;
    ctx.canvasEngine.requestRender();
  }
  drawShape(ctx, start2, end, toolCtx) {
    ctx.save();
    ctx.strokeStyle = toolCtx.primaryColor;
    ctx.lineWidth = toolCtx.brushSettings.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalAlpha = toolCtx.brushSettings.opacity;
    const x = Math.min(start2.x, end.x);
    const y = Math.min(start2.y, end.y);
    const w = Math.abs(end.x - start2.x);
    const h = Math.abs(end.y - start2.y);
    ctx.beginPath();
    switch (toolCtx.shapeType) {
      case "line":
        ctx.moveTo(start2.x, start2.y);
        ctx.lineTo(end.x, end.y);
        break;
      case "rectangle":
        ctx.rect(x, y, w, h);
        break;
      case "ellipse":
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        break;
      case "triangle":
        ctx.moveTo(x + w / 2, y);
        ctx.lineTo(x + w, y + h);
        ctx.lineTo(x, y + h);
        ctx.closePath();
        break;
    }
    ctx.stroke();
    ctx.restore();
  }
};
var PanTool = class {
  constructor() {
    this.type = "pan";
  }
  onPointerDown(point, ctx) {
    const screenPos = ctx.transformManager.canvasToScreen(point.x, point.y);
    ctx.transformManager.startPan(screenPos.x, screenPos.y);
  }
  onPointerMove(point, ctx) {
    const screenPos = ctx.transformManager.canvasToScreen(point.x, point.y);
    ctx.transformManager.movePan(screenPos.x, screenPos.y);
  }
  onPointerUp(_point, ctx) {
    ctx.transformManager.endPan();
  }
};
function createTool(type) {
  switch (type) {
    case "brush":
      return new BrushTool();
    case "eraser":
      return new EraserTool();
    case "eyedropper":
      return new EyedropperTool();
    case "fill":
      return new FillTool();
    case "shape":
      return new ShapeTool();
    case "pan":
      return new PanTool();
    default:
      return new BrushTool();
  }
}

// app/javascript/drawing/persistence.ts
var DB_NAME = "layer-drawing-db";
var DB_VERSION = 1;
var STORE_NAME = "drawings";
var DrawingStorage = class {
  constructor() {
    this.db = null;
    this.saveTimer = null;
    this.dirty = false;
    this.onDirtyChange = null;
    this.onSaveStatusChange = null;
  }
  async open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "roomCode" });
        }
      };
      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve();
      };
      request.onerror = () => {
        console.error("[DrawingStorage] Failed to open IndexedDB");
        reject(request.error);
      };
    });
  }
  async saveState(roomCode, data) {
    if (!this.db) await this.open();
    if (!this.db) return;
    this.notifyStatus("saving");
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put({ roomCode, ...data });
      tx.oncomplete = () => {
        this.dirty = false;
        this.notifyStatus("saved");
        if (this.onDirtyChange) this.onDirtyChange(false);
        resolve();
      };
      tx.onerror = () => {
        console.error("[DrawingStorage] Save failed");
        reject(tx.error);
      };
    });
  }
  async loadState(roomCode) {
    if (!this.db) await this.open();
    if (!this.db) return null;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(roomCode);
      request.onsuccess = () => {
        const result = request.result;
        if (result) {
          const { roomCode: _, ...data } = result;
          resolve(data);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => {
        console.error("[DrawingStorage] Load failed");
        reject(request.error);
      };
    });
  }
  async deleteState(roomCode) {
    if (!this.db) await this.open();
    if (!this.db) return;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(roomCode);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  markDirty() {
    if (!this.dirty) {
      this.dirty = true;
      this.notifyStatus("dirty");
      if (this.onDirtyChange) this.onDirtyChange(true);
    }
  }
  isDirty() {
    return this.dirty;
  }
  scheduleSave(roomCode, getState, delayMs = 5e3) {
    this.markDirty();
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
    }
    this.saveTimer = window.setTimeout(async () => {
      this.saveTimer = null;
      try {
        const data = getState();
        await this.saveState(roomCode, data);
      } catch (e) {
        console.error("[DrawingStorage] Auto-save failed:", e);
      }
    }, delayMs);
  }
  async saveNow(roomCode, getState) {
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (this.dirty) {
      try {
        const data = getState();
        await this.saveState(roomCode, data);
      } catch (e) {
        console.error("[DrawingStorage] Immediate save failed:", e);
      }
    }
  }
  onDirty(cb) {
    this.onDirtyChange = cb;
  }
  onStatusChange(cb) {
    this.onSaveStatusChange = cb;
  }
  notifyStatus(status) {
    if (this.onSaveStatusChange) this.onSaveStatusChange(status);
  }
  destroy() {
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
};

// app/javascript/drawing/brush_cursor.ts
var BrushCursor = class {
  constructor(canvasEngine, transformManager, displayCanvas) {
    this.isDrawing = false;
    this.enabled = true;
    this._brushSize = 12;
    this._brushHardness = 0.8;
    this.canvasEngine = canvasEngine;
    this.transformManager = transformManager;
    this.displayCanvas = displayCanvas;
    this.setupEvents();
  }
  setupEvents() {
    this.displayCanvas.addEventListener("pointermove", (e) => {
      if (this.isDrawing || !this.enabled) return;
      const rect = this.displayCanvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const canvasPos = this.transformManager.screenToCanvas(screenX, screenY);
      const brushSize = this.getCurrentBrushSize();
      const brushHardness = this.getCurrentBrushHardness();
      this.canvasEngine.setBrushCursor(canvasPos.x, canvasPos.y, brushSize, brushHardness);
    });
    this.displayCanvas.addEventListener("pointerleave", () => {
      this.canvasEngine.hideBrushCursor();
    });
    this.displayCanvas.addEventListener("pointerenter", (e) => {
      if (!this.isDrawing && this.enabled) {
        const rect = this.displayCanvas.getBoundingClientRect();
        const screenX = e.clientX - rect.left;
        const screenY = e.clientY - rect.top;
        const canvasPos = this.transformManager.screenToCanvas(screenX, screenY);
        this.canvasEngine.setBrushCursor(canvasPos.x, canvasPos.y, this.getCurrentBrushSize(), this.getCurrentBrushHardness());
      }
    });
  }
  getCurrentBrushSize() {
    return this._brushSize;
  }
  getCurrentBrushHardness() {
    return this._brushHardness;
  }
  updateBrushSettings(settings) {
    this._brushSize = settings.size;
    this._brushHardness = settings.hardness;
  }
  setDrawing(drawing) {
    this.isDrawing = drawing;
    if (drawing) {
      this.canvasEngine.hideBrushCursor();
      this.displayCanvas.style.cursor = "none";
    } else {
      this.displayCanvas.style.cursor = "none";
    }
  }
  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.canvasEngine.hideBrushCursor();
      this.displayCanvas.style.cursor = "crosshair";
    } else {
      this.displayCanvas.style.cursor = "none";
    }
  }
  destroy() {
    this.displayCanvas.style.cursor = "crosshair";
  }
};

// app/javascript/drawing/realtime_sync.ts
var RealtimeSync = class {
  constructor(roomCode, canvasEngine, canvasWidth, canvasHeight, userId, userName) {
    this.remoteCursors = /* @__PURE__ */ new Map();
    this.pusherChannel = null;
    this.cursorBroadcastInterval = null;
    this.cursorCleanupInterval = null;
    this.localCursorPos = null;
    // Assign colors to remote users
    this.userColors = /* @__PURE__ */ new Map();
    this.colorPalette = [
      "#FF6B6B",
      "#4ECDC4",
      "#FFE66D",
      "#A8E6CF",
      "#FF8B94",
      "#98D8C8",
      "#F7DC6F",
      "#BB8FCE",
      "#85C1E9",
      "#F1948A",
      "#82E0AA",
      "#F8C471"
    ];
    this.colorIndex = 0;
    this.roomCode = roomCode;
    this.canvasEngine = canvasEngine;
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.userId = userId;
    this.userName = userName;
    this.remoteBrushEngine = new BrushEngine();
    this.overlayCanvas = new OffscreenCanvas(canvasWidth, canvasHeight);
    this.overlayCtx = this.overlayCanvas.getContext("2d");
    this.connect();
  }
  connect() {
    if (typeof window.Pusher === "undefined") {
      console.warn("[RealtimeSync] Pusher not available, real-time sync disabled");
      return;
    }
    const pusher = window.__pusher;
    if (!pusher) {
      console.warn("[RealtimeSync] Pusher instance not found");
      return;
    }
    const channelName = `presence-drawing-${this.roomCode}`;
    this.pusherChannel = pusher.subscribe(channelName);
    this.pusherChannel.bind("pusher:subscription_succeeded", () => {
      console.log("[RealtimeSync] Connected to drawing channel");
    });
    this.pusherChannel.bind("client-stroke", (data) => {
      if (data.userId === this.userId) return;
      this.renderRemoteStroke(data);
    });
    this.pusherChannel.bind("client-cursor", (data) => {
      if (data.userId === this.userId) return;
      this.updateRemoteCursor(data);
    });
    this.pusherChannel.bind("pusher:member_removed", (member) => {
      this.remoteCursors.delete(member.id);
      this.renderOverlay();
    });
    this.cursorBroadcastInterval = window.setInterval(() => {
      this.broadcastCursor();
    }, 100);
    this.cursorCleanupInterval = window.setInterval(() => {
      const now2 = Date.now();
      let changed = false;
      this.remoteCursors.forEach((cursor, id) => {
        if (now2 - cursor.lastUpdate > 5e3) {
          this.remoteCursors.delete(id);
          changed = true;
        }
      });
      if (changed) this.renderOverlay();
    }, 2e3);
  }
  updateLocalCursor(x, y) {
    this.localCursorPos = { x, y };
  }
  broadcastStroke(points, brush, color, preset) {
    if (!this.pusherChannel) return;
    let sampledPoints = points;
    if (points.length > 100) {
      const step = Math.ceil(points.length / 100);
      sampledPoints = points.filter((_, i) => i % step === 0 || i === points.length - 1);
    }
    const data = {
      userId: this.userId,
      points: sampledPoints,
      brush: {
        size: brush.size,
        opacity: brush.opacity,
        flow: brush.flow,
        spacing: brush.spacing,
        hardness: brush.hardness,
        jitter: brush.jitter
      },
      color,
      preset
    };
    try {
      this.pusherChannel.trigger("client-stroke", data);
    } catch (e) {
      this.sendViaServer("stroke", data);
    }
  }
  broadcastCursor() {
    if (!this.pusherChannel || !this.localCursorPos) return;
    try {
      this.pusherChannel.trigger("client-cursor", {
        userId: this.userId,
        userName: this.userName,
        x: this.localCursorPos.x,
        y: this.localCursorPos.y
      });
    } catch (e) {
    }
  }
  async sendViaServer(type, data) {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "";
    try {
      await fetch(`/drawing/room/${this.roomCode}/signal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken
        },
        body: JSON.stringify({ type, data })
      });
    } catch (e) {
      console.error("[RealtimeSync] Failed to send signal:", e);
    }
  }
  getUserColor(userId) {
    if (!this.userColors.has(userId)) {
      this.userColors.set(userId, this.colorPalette[this.colorIndex % this.colorPalette.length]);
      this.colorIndex++;
    }
    return this.userColors.get(userId);
  }
  updateRemoteCursor(data) {
    this.remoteCursors.set(data.userId, {
      userId: data.userId,
      userName: data.userName,
      x: data.x,
      y: data.y,
      color: this.getUserColor(data.userId),
      lastUpdate: Date.now()
    });
    this.renderOverlay();
  }
  renderRemoteStroke(data) {
    if (data.points.length === 0) return;
    const brush = {
      size: data.brush.size || 12,
      opacity: data.brush.opacity || 0.8,
      flow: data.brush.flow || 1,
      spacing: data.brush.spacing || 0.15,
      hardness: data.brush.hardness || 0.8,
      jitter: data.brush.jitter || 0,
      smoothing: 0,
      symmetry: "none",
      texture: null
    };
    this.remoteBrushEngine.beginStroke(this.canvasWidth, this.canvasHeight);
    for (const pt of data.points) {
      this.remoteBrushEngine.addPoint(
        { x: pt.x, y: pt.y, pressure: pt.pressure, tiltX: 0, tiltY: 0, timestamp: 0 },
        brush,
        data.color
      );
    }
    this.remoteBrushEngine.endStroke(this.overlayCtx, brush.opacity, "source-over");
    this.canvasEngine.setRemoteOverlay(this.overlayCanvas);
    this.canvasEngine.requestRender();
  }
  renderOverlay() {
    this.canvasEngine.requestRender();
  }
  getChannel() {
    return this.pusherChannel;
  }
  getRemoteCursors() {
    return Array.from(this.remoteCursors.values());
  }
  clearOverlay() {
    this.overlayCtx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
    this.canvasEngine.setRemoteOverlay(this.overlayCanvas);
    this.canvasEngine.requestRender();
  }
  destroy() {
    if (this.cursorBroadcastInterval) {
      clearInterval(this.cursorBroadcastInterval);
    }
    if (this.cursorCleanupInterval) {
      clearInterval(this.cursorCleanupInterval);
    }
    if (this.pusherChannel) {
      this.pusherChannel.unbind_all();
      const pusher = window.__pusher;
      if (pusher) {
        pusher.unsubscribe(`presence-drawing-${this.roomCode}`);
      }
    }
    this.canvasEngine.setRemoteOverlay(null);
  }
};

// app/javascript/drawing/relay_manager.ts
var RelayManager = class {
  constructor(roomCode, userId, userName, isHost, onDrawingEnabledChange) {
    this.channel = null;
    this.state = null;
    this.clockSkew = 0;
    this.timerInterval = null;
    this.advanceTimeout = null;
    this.overlayEl = null;
    this.turnTransitionTimeout = null;
    // Participant name cache
    this.participantNames = /* @__PURE__ */ new Map();
    this.roomCode = roomCode;
    this.userId = userId;
    this.userName = userName;
    this.isHost = isHost;
    this.onDrawingEnabledChange = onDrawingEnabledChange;
    this.overlayEl = document.getElementById("drawing-relay-overlay");
    this.setupHostButtons();
  }
  bindToChannel(channel) {
    if (!channel) return;
    this.channel = channel;
    channel.bind("relay-started", (data) => {
      this.onRelayStarted(data);
    });
    channel.bind("relay-turn-changed", (data) => {
      this.onTurnChanged(data);
    });
    channel.bind("relay-finished", (data) => {
      this.onRelayFinished(data);
    });
    channel.bind("pusher:member_removed", (member) => {
      if (!this.state || this.state.status !== "playing") return;
      const removedId = parseInt(member.id, 10);
      if (removedId === this.state.currentDrawerId && this.isHost) {
        this.postAdvance();
      }
    });
    channel.bind("pusher:subscription_succeeded", (members) => {
      if (members && members.each) {
        members.each((member) => {
          if (member.info?.name) {
            this.participantNames.set(parseInt(member.id, 10), member.info.name);
          }
        });
      }
    });
    channel.bind("pusher:member_added", (member) => {
      if (member.info?.name) {
        this.participantNames.set(parseInt(member.id, 10), member.info.name);
      }
    });
  }
  setupHostButtons() {
    const startBtn = document.getElementById("relay-start-btn");
    const stopBtn = document.getElementById("relay-stop-btn");
    if (this.isHost && startBtn) {
      startBtn.classList.remove("hidden");
      startBtn.classList.add("flex");
      startBtn.addEventListener("click", () => {
        this.showSettingsDropdown();
      });
    }
    if (this.isHost && stopBtn) {
      stopBtn.addEventListener("click", () => {
        this.stopRelay();
      });
    }
  }
  showSettingsDropdown() {
    const existing = document.getElementById("relay-settings-dropdown");
    if (existing) {
      existing.remove();
      return;
    }
    const startBtn = document.getElementById("relay-start-btn");
    if (!startBtn) return;
    const dropdown = document.createElement("div");
    dropdown.id = "relay-settings-dropdown";
    dropdown.className = "absolute top-12 right-0 bg-gray-800 border border-gray-700 rounded-lg p-4 shadow-xl z-50";
    dropdown.style.minWidth = "220px";
    dropdown.innerHTML = `
      <div class="text-white text-sm font-bold mb-3">\uB9B4\uB808\uC774 \uC124\uC815</div>
      <div class="mb-3">
        <label class="text-gray-400 text-xs block mb-1">\uD134 \uC2DC\uAC04</label>
        <select id="relay-turn-duration" class="w-full bg-gray-700 text-white text-sm rounded px-2 py-1.5 border border-gray-600">
          <option value="15">15\uCD08</option>
          <option value="30" selected>30\uCD08</option>
          <option value="60">60\uCD08</option>
        </select>
      </div>
      <div class="mb-3">
        <label class="text-gray-400 text-xs block mb-1">\uB77C\uC6B4\uB4DC \uC218</label>
        <select id="relay-max-rounds" class="w-full bg-gray-700 text-white text-sm rounded px-2 py-1.5 border border-gray-600">
          <option value="1">1 \uB77C\uC6B4\uB4DC</option>
          <option value="2">2 \uB77C\uC6B4\uB4DC</option>
          <option value="3" selected>3 \uB77C\uC6B4\uB4DC</option>
          <option value="4">4 \uB77C\uC6B4\uB4DC</option>
          <option value="5">5 \uB77C\uC6B4\uB4DC</option>
        </select>
      </div>
      <button id="relay-settings-start" class="w-full bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-lg py-2 transition-colors">
        \uC2DC\uC791\uD558\uAE30
      </button>
    `;
    startBtn.parentElement.style.position = "relative";
    startBtn.parentElement.appendChild(dropdown);
    document.getElementById("relay-settings-start")?.addEventListener("click", () => {
      const duration = parseInt(document.getElementById("relay-turn-duration").value, 10);
      const rounds = parseInt(document.getElementById("relay-max-rounds").value, 10);
      dropdown.remove();
      this.startRelay({ turnDuration: duration, maxRounds: rounds });
    });
    const closeHandler = (e) => {
      if (!dropdown.contains(e.target) && e.target !== startBtn) {
        dropdown.remove();
        document.removeEventListener("click", closeHandler);
      }
    };
    setTimeout(() => document.addEventListener("click", closeHandler), 0);
  }
  async startRelay(options) {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "";
    try {
      const resp = await fetch(`/drawing/room/${this.roomCode}/relay/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken
        },
        body: JSON.stringify({
          turn_duration: options.turnDuration,
          max_rounds: options.maxRounds
        })
      });
      const data = await resp.json();
      if (!data.success) {
        alert(data.error || "\uB9B4\uB808\uC774 \uC2DC\uC791 \uC2E4\uD328");
      }
    } catch (e) {
      console.error("[RelayManager] Start failed:", e);
    }
  }
  async stopRelay() {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "";
    try {
      await fetch(`/drawing/room/${this.roomCode}/relay/stop`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken
        }
      });
    } catch (e) {
      console.error("[RelayManager] Stop failed:", e);
    }
  }
  async postAdvance() {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "";
    try {
      await fetch(`/drawing/room/${this.roomCode}/relay/advance`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken
        }
      });
    } catch (e) {
      console.error("[RelayManager] Advance failed:", e);
    }
  }
  onRelayStarted(data) {
    this.state = data;
    this.calculateClockSkew(data.serverTime);
    this.updateDrawingEnabled();
    this.showHostButtons(true);
    this.startTimer();
    this.renderOverlay();
    this.showTurnTransition();
  }
  onTurnChanged(data) {
    this.state = data;
    this.calculateClockSkew(data.serverTime);
    this.updateDrawingEnabled();
    this.startTimer();
    this.renderOverlay();
    this.showTurnTransition();
  }
  onRelayFinished(data) {
    this.state = data;
    this.stopTimer();
    this.onDrawingEnabledChange(true);
    this.showHostButtons(false);
    this.renderFinishedOverlay();
    setTimeout(() => {
      this.clearOverlay();
      this.setToolbarOpacity(1);
    }, 3e3);
  }
  calculateClockSkew(serverTimeStr) {
    const serverTime = new Date(serverTimeStr).getTime();
    this.clockSkew = serverTime - Date.now();
  }
  getAdjustedNow() {
    return Date.now() + this.clockSkew;
  }
  updateDrawingEnabled() {
    if (!this.state || this.state.status !== "playing") {
      this.onDrawingEnabledChange(true);
      this.setToolbarOpacity(1);
      return;
    }
    const isMyTurn = this.state.currentDrawerId === this.userId;
    this.onDrawingEnabledChange(isMyTurn);
    this.setToolbarOpacity(isMyTurn ? 1 : 0.5);
  }
  setToolbarOpacity(opacity) {
    const toolbar = document.getElementById("drawing-toolbar");
    const props = document.getElementById("drawing-properties");
    const colorPicker = document.getElementById("drawing-color-picker");
    [toolbar, props, colorPicker].forEach((el) => {
      if (el) el.style.opacity = String(opacity);
    });
  }
  showHostButtons(playing) {
    const startBtn = document.getElementById("relay-start-btn");
    const stopBtn = document.getElementById("relay-stop-btn");
    if (this.isHost) {
      if (startBtn) {
        startBtn.classList.toggle("hidden", playing);
        startBtn.classList.toggle("flex", !playing);
      }
      if (stopBtn) {
        stopBtn.classList.toggle("hidden", !playing);
        stopBtn.classList.toggle("flex", playing);
      }
    }
  }
  startTimer() {
    this.stopTimer();
    this.timerInterval = window.setInterval(() => {
      this.updateTimerUI();
    }, 1e3);
    this.scheduleAdvance();
  }
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.advanceTimeout) {
      clearTimeout(this.advanceTimeout);
      this.advanceTimeout = null;
    }
  }
  getTimeRemaining() {
    if (!this.state || !this.state.turnStartedAt) return 0;
    const turnStart = new Date(this.state.turnStartedAt).getTime();
    const elapsed = (this.getAdjustedNow() - turnStart) / 1e3;
    return Math.max(0, this.state.turnDuration - elapsed);
  }
  scheduleAdvance() {
    if (this.advanceTimeout) clearTimeout(this.advanceTimeout);
    const remaining = this.getTimeRemaining();
    const isCurrentDrawer = this.state?.currentDrawerId === this.userId;
    const delay = isCurrentDrawer ? remaining * 1e3 : (remaining + 2) * 1e3;
    this.advanceTimeout = window.setTimeout(() => {
      if (this.state?.status === "playing") {
        this.postAdvance();
      }
    }, Math.max(0, delay));
  }
  updateTimerUI() {
    const timerEl = document.getElementById("relay-timer-value");
    if (!timerEl) return;
    const remaining = Math.ceil(this.getTimeRemaining());
    timerEl.textContent = `${remaining}\uCD08`;
    if (remaining <= 5) {
      timerEl.className = "text-red-400 font-bold animate-pulse";
    } else if (remaining <= 10) {
      timerEl.className = "text-yellow-400 font-bold";
    } else {
      timerEl.className = "text-green-400 font-bold";
    }
  }
  getParticipantName(userId) {
    if (userId === this.userId) return this.userName;
    return this.participantNames.get(userId) || `User ${userId}`;
  }
  renderOverlay() {
    if (!this.overlayEl || !this.state) return;
    const isMyTurn = this.state.currentDrawerId === this.userId;
    const currentDrawerName = this.state.currentDrawerId ? this.getParticipantName(this.state.currentDrawerId) : "?";
    const remaining = Math.ceil(this.getTimeRemaining());
    const turnOrderHTML = this.state.turnOrder.map((uid, idx) => {
      const name = uid === this.userId ? "You" : this.getParticipantName(uid);
      const isCurrent = idx === this.state.currentTurnIndex;
      const cls = isCurrent ? "text-purple-300 font-bold" : "text-gray-500";
      return `<span class="${cls}">${name}</span>`;
    }).join(' <span class="text-gray-600">&rarr;</span> ');
    let timerClass = "text-green-400 font-bold";
    if (remaining <= 5) timerClass = "text-red-400 font-bold animate-pulse";
    else if (remaining <= 10) timerClass = "text-yellow-400 font-bold";
    this.overlayEl.innerHTML = `
      <div style="pointer-events: none;" class="fixed top-14 left-1/2 -translate-x-1/2 z-[10000]">
        <div class="bg-gray-900/90 backdrop-blur border border-gray-700 rounded-xl px-5 py-2.5 shadow-2xl flex items-center space-x-4 text-sm">
          <span class="text-gray-400">\uB77C\uC6B4\uB4DC <span class="text-white font-bold">${this.state.currentRound}/${this.state.maxRounds}</span></span>
          <span class="text-gray-600">|</span>
          <span class="text-gray-400">\u{1F3A8} <span class="text-white font-medium">${currentDrawerName}</span> \uCC28\uB840</span>
          <span class="text-gray-600">|</span>
          <span class="text-gray-400">\u23F1 <span id="relay-timer-value" class="${timerClass}">${remaining}\uCD08</span></span>
        </div>
        <div class="text-center mt-1.5 text-xs">${turnOrderHTML}</div>
      </div>
      ${!isMyTurn ? `
        <div style="pointer-events: none;" class="fixed inset-0 z-[9999] border-4 border-purple-500/30 rounded-none">
          <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-purple-400/40">
            <svg class="w-16 h-16" fill="currentColor" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
          </div>
        </div>
      ` : ""}
    `;
  }
  showTurnTransition() {
    if (this.turnTransitionTimeout) clearTimeout(this.turnTransitionTimeout);
    if (!this.state || !this.overlayEl) return;
    const isMyTurn = this.state.currentDrawerId === this.userId;
    const drawerName = this.state.currentDrawerId ? this.getParticipantName(this.state.currentDrawerId) : "?";
    const message = isMyTurn ? "\uB2F9\uC2E0 \uCC28\uB840!" : `${drawerName} \uCC28\uB840`;
    const color = isMyTurn ? "text-purple-300" : "text-gray-300";
    const transitionEl = document.createElement("div");
    transitionEl.style.pointerEvents = "none";
    transitionEl.className = `fixed inset-0 z-[10001] flex items-center justify-center`;
    transitionEl.innerHTML = `
      <div class="text-4xl font-black ${color} animate-bounce drop-shadow-2xl">
        ${message}
      </div>
    `;
    this.overlayEl.appendChild(transitionEl);
    this.turnTransitionTimeout = window.setTimeout(() => {
      transitionEl.remove();
    }, 1500);
  }
  renderFinishedOverlay() {
    if (!this.overlayEl) return;
    this.overlayEl.innerHTML = `
      <div style="pointer-events: none;" class="fixed top-14 left-1/2 -translate-x-1/2 z-[10000]">
        <div class="bg-gray-900/90 backdrop-blur border border-green-700 rounded-xl px-5 py-2.5 shadow-2xl text-sm text-center">
          <span class="text-green-400 font-bold">\uB9B4\uB808\uC774 \uC644\uB8CC!</span>
        </div>
      </div>
    `;
  }
  clearOverlay() {
    if (this.overlayEl) {
      this.overlayEl.innerHTML = "";
    }
  }
  destroy() {
    this.stopTimer();
    if (this.turnTransitionTimeout) clearTimeout(this.turnTransitionTimeout);
    this.clearOverlay();
    if (this.channel) {
      this.channel.unbind("relay-started");
      this.channel.unbind("relay-turn-changed");
      this.channel.unbind("relay-finished");
    }
  }
};

// app/javascript/drawing/chat_panel.ts
var ChatPanel = class {
  constructor(roomCode, userId, userName) {
    this.containerEl = null;
    this.messagesEl = null;
    this.inputEl = null;
    this.toggleBtn = null;
    this.badgeEl = null;
    this.isOpen = false;
    this.channel = null;
    this.guessCallback = null;
    this.unreadCount = 0;
    this.roomCode = roomCode;
    this.userId = userId;
    this.userName = userName;
    this.csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "";
    this.createUI();
  }
  bindToChannel(channel) {
    if (!channel) return;
    this.channel = channel;
    channel.bind("chat-message", (data) => {
      this.addMessage(data);
    });
    channel.bind("catch-mind-correct-guess", (data) => {
      this.addMessage({
        userId: 0,
        userName: "system",
        content: `${data.guesserName}\uB2D8\uC774 \uC815\uB2F5\uC744 \uB9DE\uD614\uC2B5\uB2C8\uB2E4! (${data.word})`,
        type: "correct",
        timestamp: Date.now()
      });
    });
    channel.bind("catch-mind-started", () => {
      this.addSystemMessage("\uCE90\uCE58\uB9C8\uC778\uB4DC \uAC8C\uC784\uC774 \uC2DC\uC791\uB418\uC5C8\uC2B5\uB2C8\uB2E4!");
    });
    channel.bind("catch-mind-finished", () => {
      this.addSystemMessage("\uCE90\uCE58\uB9C8\uC778\uB4DC \uAC8C\uC784\uC774 \uC885\uB8CC\uB418\uC5C8\uC2B5\uB2C8\uB2E4!");
    });
    channel.bind("pusher:member_added", (member) => {
      const name = member.info?.name || `User ${member.id}`;
      this.addSystemMessage(`${name}\uB2D8\uC774 \uC785\uC7A5\uD588\uC2B5\uB2C8\uB2E4`);
    });
    channel.bind("pusher:member_removed", (member) => {
      const name = member.info?.name || `User ${member.id}`;
      this.addSystemMessage(`${name}\uB2D8\uC774 \uD1F4\uC7A5\uD588\uC2B5\uB2C8\uB2E4`);
    });
  }
  setGuessCallback(cb) {
    this.guessCallback = cb;
  }
  showHint(text) {
    this.addMessage({
      userId: 0,
      userName: "system",
      content: text,
      type: "hint",
      timestamp: Date.now()
    });
  }
  createUI() {
    this.toggleBtn = document.getElementById("chat-toggle-btn");
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener("click", () => this.toggle());
    }
    this.badgeEl = document.getElementById("chat-unread-badge");
    this.containerEl = document.createElement("div");
    this.containerEl.id = "drawing-chat-panel";
    this.containerEl.className = "fixed bottom-4 right-4 w-80 bg-gray-900/95 backdrop-blur border border-gray-700 rounded-xl shadow-2xl z-[10002] flex flex-col hidden";
    this.containerEl.style.height = "400px";
    this.containerEl.innerHTML = `
      <div class="flex items-center justify-between px-3 py-2 border-b border-gray-700">
        <span class="text-white text-sm font-bold">\uCC44\uD305</span>
        <button id="chat-close-btn" class="text-gray-400 hover:text-white transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>
      <div id="chat-messages" class="flex-1 overflow-y-auto p-2 space-y-1 text-sm"></div>
      <div class="border-t border-gray-700 p-2">
        <div class="flex space-x-2">
          <input id="chat-input" type="text" maxlength="200" placeholder="\uBA54\uC2DC\uC9C0\uB97C \uC785\uB825\uD558\uC138\uC694..."
            class="flex-1 bg-gray-800 text-white text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none"
            autocomplete="off" />
          <button id="chat-send-btn" class="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-lg transition-colors">
            \uC804\uC1A1
          </button>
        </div>
      </div>
    `;
    document.getElementById("drawing-app-container")?.appendChild(this.containerEl);
    this.messagesEl = this.containerEl.querySelector("#chat-messages");
    this.inputEl = this.containerEl.querySelector("#chat-input");
    this.containerEl.querySelector("#chat-close-btn")?.addEventListener("click", () => this.toggle());
    this.containerEl.querySelector("#chat-send-btn")?.addEventListener("click", () => this.sendMessage());
    this.inputEl?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.sendMessage();
      }
      e.stopPropagation();
    });
  }
  toggle() {
    this.isOpen = !this.isOpen;
    if (this.containerEl) {
      this.containerEl.classList.toggle("hidden", !this.isOpen);
    }
    if (this.isOpen) {
      this.unreadCount = 0;
      this.updateBadge();
      this.inputEl?.focus();
      this.scrollToBottom();
    }
  }
  async sendMessage() {
    if (!this.inputEl) return;
    const text = this.inputEl.value.trim();
    if (!text) return;
    this.inputEl.value = "";
    if (this.guessCallback) {
      this.guessCallback(text);
    }
    try {
      await fetch(`/drawing/room/${this.roomCode}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": this.csrfToken
        },
        body: JSON.stringify({ message: text })
      });
    } catch (e) {
      console.error("[ChatPanel] Send failed:", e);
    }
  }
  addMessage(msg) {
    if (!this.messagesEl) return;
    const div = document.createElement("div");
    switch (msg.type) {
      case "system":
        div.className = "text-gray-500 text-xs text-center py-0.5";
        div.textContent = msg.content;
        break;
      case "hint":
        div.className = "text-yellow-400 text-xs text-center py-0.5 font-medium";
        div.textContent = msg.content;
        break;
      case "correct":
        div.className = "text-green-400 text-xs text-center py-1 font-bold bg-green-900/30 rounded";
        div.textContent = msg.content;
        break;
      default: {
        const isMe = msg.userId === this.userId;
        div.className = "py-0.5";
        const nameSpan = document.createElement("span");
        nameSpan.className = isMe ? "text-purple-400 font-bold text-xs" : "text-blue-400 font-bold text-xs";
        nameSpan.textContent = msg.userName;
        const contentSpan = document.createElement("span");
        contentSpan.className = "text-gray-300 text-xs ml-1";
        contentSpan.textContent = msg.content;
        div.appendChild(nameSpan);
        div.appendChild(contentSpan);
        break;
      }
    }
    this.messagesEl.appendChild(div);
    while (this.messagesEl.children.length > 200) {
      this.messagesEl.removeChild(this.messagesEl.firstChild);
    }
    this.scrollToBottom();
    if (!this.isOpen && msg.type === "user" && msg.userId !== this.userId) {
      this.unreadCount++;
      this.updateBadge();
    }
  }
  addSystemMessage(content) {
    this.addMessage({
      userId: 0,
      userName: "system",
      content,
      type: "system",
      timestamp: Date.now()
    });
  }
  scrollToBottom() {
    if (this.messagesEl) {
      this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    }
  }
  updateBadge() {
    if (!this.badgeEl) return;
    if (this.unreadCount > 0) {
      this.badgeEl.textContent = String(this.unreadCount > 99 ? "99+" : this.unreadCount);
      this.badgeEl.classList.remove("hidden");
    } else {
      this.badgeEl.classList.add("hidden");
    }
  }
  destroy() {
    if (this.channel) {
      this.channel.unbind("chat-message");
      this.channel.unbind("catch-mind-correct-guess");
      this.channel.unbind("catch-mind-started");
      this.channel.unbind("catch-mind-finished");
    }
    this.containerEl?.remove();
  }
};

// app/javascript/drawing/catch_mind_manager.ts
var CatchMindManager = class {
  constructor(roomCode, userId, userName, isHost, onDrawingEnabledChange) {
    this.channel = null;
    this.chatPanel = null;
    this.state = null;
    this.clockSkew = 0;
    this.timerInterval = null;
    this.advanceTimeout = null;
    this.overlayEl = null;
    this.turnTransitionTimeout = null;
    this.participantNames = /* @__PURE__ */ new Map();
    this.roomCode = roomCode;
    this.userId = userId;
    this.userName = userName;
    this.isHost = isHost;
    this.onDrawingEnabledChange = onDrawingEnabledChange;
    this.overlayEl = document.getElementById("drawing-relay-overlay");
    this.csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "";
  }
  setChatPanel(chatPanel) {
    this.chatPanel = chatPanel;
  }
  bindToChannel(channel) {
    if (!channel) return;
    this.channel = channel;
    channel.bind("catch-mind-started", (data) => {
      this.onGameStarted(data);
    });
    channel.bind("catch-mind-turn-changed", (data) => {
      this.onTurnChanged(data);
    });
    channel.bind("catch-mind-finished", (data) => {
      this.onGameFinished(data);
    });
    channel.bind("catch-mind-correct-guess", (data) => {
    });
    channel.bind("pusher:subscription_succeeded", (members) => {
      if (members && members.each) {
        members.each((member) => {
          if (member.info?.name) {
            this.participantNames.set(parseInt(member.id, 10), member.info.name);
          }
        });
      }
    });
    channel.bind("pusher:member_added", (member) => {
      if (member.info?.name) {
        this.participantNames.set(parseInt(member.id, 10), member.info.name);
      }
    });
    channel.bind("pusher:member_removed", (member) => {
      if (!this.state || this.state.status !== "playing") return;
      const removedId = parseInt(member.id, 10);
      if (removedId === this.state.currentDrawerId && this.isHost) {
        this.postAdvance();
      }
    });
  }
  isActive() {
    return this.state?.status === "playing";
  }
  async startGame(roundDuration, maxRounds) {
    try {
      const resp = await fetch(`/drawing/room/${this.roomCode}/catch_mind/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": this.csrfToken
        },
        body: JSON.stringify({ round_duration: roundDuration, max_rounds: maxRounds })
      });
      const data = await resp.json();
      if (!data.success) {
        alert(data.error || "\uCE90\uCE58\uB9C8\uC778\uB4DC \uC2DC\uC791 \uC2E4\uD328");
      }
    } catch (e) {
      console.error("[CatchMindManager] Start failed:", e);
    }
  }
  async stopGame() {
    try {
      await fetch(`/drawing/room/${this.roomCode}/catch_mind/stop`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": this.csrfToken
        }
      });
    } catch (e) {
      console.error("[CatchMindManager] Stop failed:", e);
    }
  }
  async sendGuess(text) {
    if (!this.state || this.state.status !== "playing") return;
    if (this.state.currentDrawerId === this.userId) return;
    try {
      const resp = await fetch(`/drawing/room/${this.roomCode}/catch_mind/guess`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": this.csrfToken
        },
        body: JSON.stringify({ guess: text })
      });
      const data = await resp.json();
      if (data.result === "close" && this.chatPanel) {
        this.chatPanel.showHint("\uAC70\uC758 \uB9DE\uC558\uC5B4\uC694! \uBE44\uC2B7\uD569\uB2C8\uB2E4!");
      }
    } catch (e) {
      console.error("[CatchMindManager] Guess failed:", e);
    }
  }
  async postAdvance() {
    try {
      await fetch(`/drawing/room/${this.roomCode}/catch_mind/advance`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": this.csrfToken
        }
      });
    } catch (e) {
      console.error("[CatchMindManager] Advance failed:", e);
    }
  }
  onGameStarted(data) {
    this.state = data;
    this.calculateClockSkew(data.serverTime);
    this.updateDrawingEnabled();
    this.startTimer();
    this.renderOverlay();
    this.showTurnTransition();
    this.setupGuessCallback();
  }
  onTurnChanged(data) {
    this.state = data;
    this.calculateClockSkew(data.serverTime);
    this.updateDrawingEnabled();
    this.startTimer();
    this.renderOverlay();
    this.showTurnTransition();
    this.setupGuessCallback();
  }
  onGameFinished(data) {
    this.state = data;
    this.stopTimer();
    this.onDrawingEnabledChange(true);
    this.renderScoreboard();
    this.teardownGuessCallback();
    setTimeout(() => {
      this.clearOverlay();
      this.setToolbarOpacity(1);
    }, 8e3);
  }
  setupGuessCallback() {
    if (this.chatPanel && this.state?.status === "playing") {
      if (this.state.currentDrawerId === this.userId) {
        this.chatPanel.setGuessCallback(null);
      } else {
        this.chatPanel.setGuessCallback((text) => this.sendGuess(text));
      }
    }
  }
  teardownGuessCallback() {
    if (this.chatPanel) {
      this.chatPanel.setGuessCallback(null);
    }
  }
  calculateClockSkew(serverTimeStr) {
    const serverTime = new Date(serverTimeStr).getTime();
    this.clockSkew = serverTime - Date.now();
  }
  getAdjustedNow() {
    return Date.now() + this.clockSkew;
  }
  updateDrawingEnabled() {
    if (!this.state || this.state.status !== "playing") {
      this.onDrawingEnabledChange(true);
      this.setToolbarOpacity(1);
      return;
    }
    const isMyTurn = this.state.currentDrawerId === this.userId;
    this.onDrawingEnabledChange(isMyTurn);
    this.setToolbarOpacity(isMyTurn ? 1 : 0.3);
  }
  setToolbarOpacity(opacity) {
    const toolbar = document.getElementById("drawing-toolbar");
    const props = document.getElementById("drawing-properties");
    const colorPicker = document.getElementById("drawing-color-picker");
    [toolbar, props, colorPicker].forEach((el) => {
      if (el) el.style.opacity = String(opacity);
    });
  }
  startTimer() {
    this.stopTimer();
    this.timerInterval = window.setInterval(() => {
      this.updateTimerUI();
    }, 1e3);
    this.scheduleAdvance();
  }
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.advanceTimeout) {
      clearTimeout(this.advanceTimeout);
      this.advanceTimeout = null;
    }
  }
  getTimeRemaining() {
    if (!this.state || !this.state.turnStartedAt) return 0;
    const turnStart = new Date(this.state.turnStartedAt).getTime();
    const elapsed = (this.getAdjustedNow() - turnStart) / 1e3;
    return Math.max(0, this.state.roundDuration - elapsed);
  }
  scheduleAdvance() {
    if (this.advanceTimeout) clearTimeout(this.advanceTimeout);
    const remaining = this.getTimeRemaining();
    const isCurrentDrawer = this.state?.currentDrawerId === this.userId;
    const delay = isCurrentDrawer ? remaining * 1e3 : (remaining + 2) * 1e3;
    this.advanceTimeout = window.setTimeout(() => {
      if (this.state?.status === "playing") {
        this.postAdvance();
      }
    }, Math.max(0, delay));
  }
  updateTimerUI() {
    const timerEl = document.getElementById("catchmind-timer-value");
    if (!timerEl) return;
    const remaining = Math.ceil(this.getTimeRemaining());
    timerEl.textContent = `${remaining}`;
    if (remaining <= 10) {
      timerEl.className = "text-2xl font-black text-red-400 animate-pulse";
    } else if (remaining <= 30) {
      timerEl.className = "text-2xl font-black text-yellow-400";
    } else {
      timerEl.className = "text-2xl font-black text-green-400";
    }
  }
  getParticipantName(userId) {
    if (userId === this.userId) return this.userName;
    return this.participantNames.get(userId) || `User ${userId}`;
  }
  getWordDisplay() {
    if (!this.state) return "";
    const isDrawer = this.state.currentDrawerId === this.userId;
    if (isDrawer && this.state.currentWord) {
      return `<span class="text-yellow-300 text-xl font-black tracking-widest">${this.state.currentWord}</span>`;
    }
    const len = this.state.wordLength || 0;
    const underscores = Array(len).fill("_").join(" ");
    return `<span class="text-gray-400 text-lg font-mono tracking-widest">${underscores}</span>`;
  }
  renderOverlay() {
    if (!this.overlayEl || !this.state) return;
    const isMyTurn = this.state.currentDrawerId === this.userId;
    const currentDrawerName = this.state.currentDrawerId ? this.getParticipantName(this.state.currentDrawerId) : "?";
    const remaining = Math.ceil(this.getTimeRemaining());
    let timerClass = "text-2xl font-black text-green-400";
    if (remaining <= 10) timerClass = "text-2xl font-black text-red-400 animate-pulse";
    else if (remaining <= 30) timerClass = "text-2xl font-black text-yellow-400";
    const sortedScores = Object.entries(this.state.scores).map(([uid, score]) => ({ uid: parseInt(uid, 10), score })).sort((a, b) => b.score - a.score).slice(0, 3);
    const scoresHTML = sortedScores.map((s, i) => {
      const medals = ["", "", ""];
      const name = this.getParticipantName(s.uid);
      return `<span class="text-xs text-gray-300">${medals[i] || ""} ${name}: <span class="text-white font-bold">${s.score}</span></span>`;
    }).join('<span class="text-gray-600 mx-1">|</span>');
    this.overlayEl.innerHTML = `
      <div style="pointer-events: none;" class="fixed top-14 left-1/2 -translate-x-1/2 z-[10000]">
        <div class="bg-gray-900/95 backdrop-blur border border-purple-700/50 rounded-xl px-5 py-3 shadow-2xl text-center min-w-[300px]">
          <div class="flex items-center justify-between mb-2">
            <span class="text-gray-400 text-xs">\uB77C\uC6B4\uB4DC <span class="text-white font-bold">${this.state.currentRound}/${this.state.maxRounds}</span></span>
            <span id="catchmind-timer-value" class="${timerClass}">${remaining}</span>
            <span class="text-gray-400 text-xs">${isMyTurn ? "\uB0B4 \uCC28\uB840" : `${currentDrawerName} \uADF8\uB9AC\uB294 \uC911`}</span>
          </div>
          <div class="mb-2">${this.getWordDisplay()}</div>
          ${sortedScores.length > 0 ? `<div class="border-t border-gray-700 pt-1.5 mt-1.5">${scoresHTML}</div>` : ""}
        </div>
      </div>
      ${!isMyTurn ? `
        <div style="pointer-events: none;" class="fixed inset-0 z-[9999] border-4 border-violet-500/30 rounded-none"></div>
      ` : ""}
    `;
  }
  showTurnTransition() {
    if (this.turnTransitionTimeout) clearTimeout(this.turnTransitionTimeout);
    if (!this.state || !this.overlayEl) return;
    const isMyTurn = this.state.currentDrawerId === this.userId;
    const message = isMyTurn ? "\uB2F9\uC2E0\uC774 \uADF8\uB9B4 \uCC28\uB840!" : `${this.getParticipantName(this.state.currentDrawerId)} \uCC28\uB840`;
    const color = isMyTurn ? "text-purple-300" : "text-gray-300";
    const transitionEl = document.createElement("div");
    transitionEl.style.pointerEvents = "none";
    transitionEl.className = "fixed inset-0 z-[10001] flex items-center justify-center";
    transitionEl.innerHTML = `
      <div class="text-center">
        <div class="text-4xl font-black ${color} animate-bounce drop-shadow-2xl mb-2">${message}</div>
        ${isMyTurn && this.state.currentWord ? `<div class="text-2xl font-bold text-yellow-300 animate-pulse">\uC81C\uC2DC\uC5B4: ${this.state.currentWord}</div>` : `<div class="text-lg text-gray-400">\uB2E8\uC5B4\uB97C \uB9DE\uCDB0\uBCF4\uC138\uC694!</div>`}
      </div>
    `;
    this.overlayEl.appendChild(transitionEl);
    this.turnTransitionTimeout = window.setTimeout(() => {
      transitionEl.remove();
    }, 2500);
  }
  renderScoreboard() {
    if (!this.overlayEl || !this.state) return;
    const sortedScores = Object.entries(this.state.scores).map(([uid, score]) => ({ uid: parseInt(uid, 10), score })).sort((a, b) => b.score - a.score);
    const medals = ["\u{1F947}", "\u{1F948}", "\u{1F949}"];
    const scoresHTML = sortedScores.map((s, i) => {
      const name = this.getParticipantName(s.uid);
      const medal = medals[i] || `${i + 1}.`;
      const isMe = s.uid === this.userId;
      return `
        <div class="flex items-center justify-between py-2 px-4 ${isMe ? "bg-purple-900/40 rounded-lg" : ""}">
          <div class="flex items-center space-x-2">
            <span class="text-xl">${medal}</span>
            <span class="${isMe ? "text-purple-300 font-bold" : "text-white"} text-sm">${name}</span>
          </div>
          <span class="text-yellow-400 font-black text-lg">${s.score}\uC810</span>
        </div>
      `;
    }).join("");
    this.overlayEl.innerHTML = `
      <div class="fixed inset-0 z-[10001] flex items-center justify-center bg-black/50">
        <div class="bg-gray-900 border border-purple-700/50 rounded-2xl p-6 shadow-2xl min-w-[320px] max-w-[400px]" style="pointer-events: auto;">
          <div class="text-center mb-4">
            <div class="text-3xl mb-1">\u{1F389}</div>
            <div class="text-white text-xl font-black">\uAC8C\uC784 \uC885\uB8CC!</div>
          </div>
          <div class="space-y-1 mb-4">${scoresHTML || '<div class="text-gray-400 text-sm text-center">\uC810\uC218 \uC5C6\uC74C</div>'}</div>
          <button id="catchmind-scoreboard-close" class="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition-colors text-sm">
            \uB2EB\uAE30
          </button>
        </div>
      </div>
    `;
    document.getElementById("catchmind-scoreboard-close")?.addEventListener("click", () => {
      this.clearOverlay();
      this.setToolbarOpacity(1);
    });
  }
  clearOverlay() {
    if (this.overlayEl) {
      this.overlayEl.innerHTML = "";
    }
  }
  destroy() {
    this.stopTimer();
    if (this.turnTransitionTimeout) clearTimeout(this.turnTransitionTimeout);
    this.clearOverlay();
    this.teardownGuessCallback();
    if (this.channel) {
      this.channel.unbind("catch-mind-started");
      this.channel.unbind("catch-mind-turn-changed");
      this.channel.unbind("catch-mind-finished");
      this.channel.unbind("catch-mind-correct-guess");
    }
  }
};

// app/javascript/drawing/texture_manager.ts
var TEXTURE_SIZE = 256;
var TextureManager = class {
  constructor() {
    this.textures = /* @__PURE__ */ new Map();
    this.thumbnails = /* @__PURE__ */ new Map();
    this.generateAll();
  }
  generateAll() {
    this.generatePaperGrain();
    this.generateCanvasWeave();
    this.generateNoise();
    this.generateHalftone();
  }
  getTexture(type) {
    if (type === "none") return null;
    return this.textures.get(type) || null;
  }
  getThumbnail(type) {
    return this.thumbnails.get(type) || "";
  }
  getAvailableTypes() {
    return [
      { type: "none", label: "\uC5C6\uC74C" },
      { type: "paper-grain", label: "\uC885\uC774\uACB0" },
      { type: "canvas-weave", label: "\uCE94\uBC84\uC2A4" },
      { type: "noise", label: "\uB178\uC774\uC988" },
      { type: "halftone", label: "\uD558\uD504\uD1A4" }
    ];
  }
  createCanvas() {
    const canvas = new OffscreenCanvas(TEXTURE_SIZE, TEXTURE_SIZE);
    const ctx = canvas.getContext("2d");
    return [canvas, ctx];
  }
  storeThumbnail(type, canvas) {
    const thumb = new OffscreenCanvas(48, 48);
    const ctx = thumb.getContext("2d");
    ctx.drawImage(canvas, 0, 0, 48, 48);
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = 48;
    tempCanvas.height = 48;
    const tempCtx = tempCanvas.getContext("2d");
    tempCtx.drawImage(thumb, 0, 0);
    this.thumbnails.set(type, tempCanvas.toDataURL("image/png"));
  }
  generatePaperGrain() {
    const [canvas, ctx] = this.createCanvas();
    const imageData = ctx.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
    const data = imageData.data;
    for (let i = 0; i < TEXTURE_SIZE * TEXTURE_SIZE; i++) {
      const x = i % TEXTURE_SIZE;
      const y = Math.floor(i / TEXTURE_SIZE);
      const fine = Math.random() * 40;
      const medium = Math.sin(x * 0.3) * Math.cos(y * 0.3) * 20;
      const coarse = Math.sin(x * 0.05 + y * 0.07) * 30;
      const value = 180 + fine + medium + coarse;
      const clamped = Math.max(0, Math.min(255, value));
      const idx = i * 4;
      data[idx] = clamped;
      data[idx + 1] = clamped;
      data[idx + 2] = clamped;
      data[idx + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
    this.textures.set("paper-grain", canvas);
    this.storeThumbnail("paper-grain", canvas);
  }
  generateCanvasWeave() {
    const [canvas, ctx] = this.createCanvas();
    const imageData = ctx.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
    const data = imageData.data;
    for (let i = 0; i < TEXTURE_SIZE * TEXTURE_SIZE; i++) {
      const x = i % TEXTURE_SIZE;
      const y = Math.floor(i / TEXTURE_SIZE);
      const warp = Math.sin(x * Math.PI / 4) * 0.5 + 0.5;
      const weft = Math.sin(y * Math.PI / 4) * 0.5 + 0.5;
      const weave = (warp + weft) / 2;
      const noise = Math.random() * 15;
      const value = 160 + weave * 60 + noise;
      const clamped = Math.max(0, Math.min(255, value));
      const idx = i * 4;
      data[idx] = clamped;
      data[idx + 1] = clamped;
      data[idx + 2] = clamped;
      data[idx + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
    this.textures.set("canvas-weave", canvas);
    this.storeThumbnail("canvas-weave", canvas);
  }
  generateNoise() {
    const [canvas, ctx] = this.createCanvas();
    const imageData = ctx.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
    const data = imageData.data;
    for (let i = 0; i < TEXTURE_SIZE * TEXTURE_SIZE; i++) {
      const value = Math.random() * 255;
      const idx = i * 4;
      data[idx] = value;
      data[idx + 1] = value;
      data[idx + 2] = value;
      data[idx + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
    this.textures.set("noise", canvas);
    this.storeThumbnail("noise", canvas);
  }
  generateHalftone() {
    const [canvas, ctx] = this.createCanvas();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    ctx.fillStyle = "#000000";
    const dotSpacing = 8;
    const maxRadius = dotSpacing * 0.4;
    for (let y = 0; y < TEXTURE_SIZE; y += dotSpacing) {
      for (let x = 0; x < TEXTURE_SIZE; x += dotSpacing) {
        const radius = maxRadius * (0.6 + Math.random() * 0.4);
        ctx.beginPath();
        ctx.arc(x + dotSpacing / 2, y + dotSpacing / 2, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    this.textures.set("halftone", canvas);
    this.storeThumbnail("halftone", canvas);
  }
};

// app/javascript/drawing/custom_brush.ts
var EDITOR_SIZE = 128;
var DISPLAY_SCALE = 2;
var CustomBrushEditor = class {
  constructor() {
    this.modal = null;
    this.canvas = null;
    this.ctx = null;
    this.isDrawing = false;
    this.brushSize = 8;
    this.isErasing = false;
    this.onApply = null;
    this.onClear = null;
    this.lastPos = null;
  }
  open(onApply, onClear, existingDataURL) {
    this.onApply = onApply;
    this.onClear = onClear;
    this.createModal();
    if (existingDataURL) {
      const img = new Image();
      img.onload = () => {
        if (this.ctx) {
          this.ctx.drawImage(img, 0, 0, EDITOR_SIZE, EDITOR_SIZE);
        }
      };
      img.src = existingDataURL;
    }
  }
  close() {
    if (this.modal) {
      this.modal.remove();
      this.modal = null;
      this.canvas = null;
      this.ctx = null;
    }
  }
  createModal() {
    this.close();
    this.modal = document.createElement("div");
    this.modal.className = "fixed inset-0 z-[100] flex items-center justify-center bg-black/60";
    this.modal.innerHTML = `
      <div class="bg-gray-800 rounded-xl shadow-2xl p-4 max-w-xs w-full mx-4" data-custom-brush-panel>
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-white text-sm font-medium">\uCEE4\uC2A4\uD140 \uBE0C\uB7EC\uC2DC \uD3B8\uC9D1</h3>
          <button class="cb-close text-gray-400 hover:text-white">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="text-xs text-gray-400 mb-2">\uD770\uC0C9\uC73C\uB85C \uADF8\uB9AC\uBA74 \uBD88\uD22C\uBA85, \uAC80\uC740 \uBC30\uACBD\uC740 \uD22C\uBA85</div>
        <div class="flex justify-center mb-3">
          <canvas class="cb-canvas border border-gray-600 rounded cursor-crosshair" width="${EDITOR_SIZE}" height="${EDITOR_SIZE}" style="width:${EDITOR_SIZE * DISPLAY_SCALE}px;height:${EDITOR_SIZE * DISPLAY_SCALE}px;image-rendering:pixelated;"></canvas>
        </div>
        <div class="flex items-center space-x-2 mb-3">
          <span class="text-gray-400 text-xs">\uD06C\uAE30:</span>
          <button class="cb-size px-2 py-0.5 rounded text-xs bg-gray-700 text-gray-300 hover:bg-gray-600" data-size="3">3px</button>
          <button class="cb-size px-2 py-0.5 rounded text-xs bg-blue-600 text-white" data-size="8">8px</button>
          <button class="cb-size px-2 py-0.5 rounded text-xs bg-gray-700 text-gray-300 hover:bg-gray-600" data-size="20">20px</button>
          <div class="border-l border-gray-600 h-4 mx-1"></div>
          <button class="cb-mode-draw px-2 py-0.5 rounded text-xs bg-blue-600 text-white">\uADF8\uB9AC\uAE30</button>
          <button class="cb-mode-erase px-2 py-0.5 rounded text-xs bg-gray-700 text-gray-300 hover:bg-gray-600">\uC9C0\uC6B0\uAE30</button>
        </div>
        <div class="flex items-center space-x-2">
          <button class="cb-clear px-3 py-1.5 rounded text-xs bg-gray-700 text-gray-300 hover:bg-gray-600">\uCD08\uAE30\uD654</button>
          <button class="cb-default px-3 py-1.5 rounded text-xs bg-gray-700 text-gray-300 hover:bg-gray-600">\uAE30\uBCF8 \uC6D0\uD615</button>
          <button class="cb-remove px-3 py-1.5 rounded text-xs bg-red-700/50 text-red-300 hover:bg-red-700">\uC81C\uAC70</button>
          <button class="cb-apply px-3 py-1.5 rounded text-xs bg-blue-600 text-white hover:bg-blue-500 ml-auto">\uC801\uC6A9</button>
        </div>
      </div>
    `;
    document.body.appendChild(this.modal);
    this.canvas = this.modal.querySelector(".cb-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.ctx.fillStyle = "#000000";
    this.ctx.fillRect(0, 0, EDITOR_SIZE, EDITOR_SIZE);
    this.bindEvents();
  }
  bindEvents() {
    if (!this.modal || !this.canvas) return;
    this.modal.querySelector(".cb-close")?.addEventListener("click", () => this.close());
    this.modal.addEventListener("click", (e) => {
      if (e.target === this.modal) this.close();
    });
    this.modal.querySelectorAll(".cb-size").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.brushSize = parseInt(btn.getAttribute("data-size") || "8");
        this.modal.querySelectorAll(".cb-size").forEach((b) => {
          b.classList.remove("bg-blue-600", "text-white");
          b.classList.add("bg-gray-700", "text-gray-300");
        });
        btn.classList.remove("bg-gray-700", "text-gray-300");
        btn.classList.add("bg-blue-600", "text-white");
      });
    });
    const drawBtn = this.modal.querySelector(".cb-mode-draw");
    const eraseBtn = this.modal.querySelector(".cb-mode-erase");
    drawBtn?.addEventListener("click", () => {
      this.isErasing = false;
      drawBtn.classList.remove("bg-gray-700", "text-gray-300");
      drawBtn.classList.add("bg-blue-600", "text-white");
      eraseBtn.classList.remove("bg-blue-600", "text-white");
      eraseBtn.classList.add("bg-gray-700", "text-gray-300");
    });
    eraseBtn?.addEventListener("click", () => {
      this.isErasing = true;
      eraseBtn.classList.remove("bg-gray-700", "text-gray-300");
      eraseBtn.classList.add("bg-blue-600", "text-white");
      drawBtn.classList.remove("bg-blue-600", "text-white");
      drawBtn.classList.add("bg-gray-700", "text-gray-300");
    });
    this.modal.querySelector(".cb-clear")?.addEventListener("click", () => {
      if (this.ctx) {
        this.ctx.fillStyle = "#000000";
        this.ctx.fillRect(0, 0, EDITOR_SIZE, EDITOR_SIZE);
      }
    });
    this.modal.querySelector(".cb-default")?.addEventListener("click", () => {
      if (this.ctx) {
        this.ctx.fillStyle = "#000000";
        this.ctx.fillRect(0, 0, EDITOR_SIZE, EDITOR_SIZE);
        this.ctx.fillStyle = "#ffffff";
        this.ctx.beginPath();
        this.ctx.arc(EDITOR_SIZE / 2, EDITOR_SIZE / 2, EDITOR_SIZE / 2 - 4, 0, Math.PI * 2);
        this.ctx.fill();
      }
    });
    this.modal.querySelector(".cb-remove")?.addEventListener("click", () => {
      if (this.onClear) this.onClear();
      this.close();
    });
    this.modal.querySelector(".cb-apply")?.addEventListener("click", () => {
      if (this.canvas && this.onApply) {
        const dataURL = this.canvas.toDataURL("image/png");
        this.onApply({
          width: EDITOR_SIZE,
          height: EDITOR_SIZE,
          dataURL
        });
      }
      this.close();
    });
    const getCanvasPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) / DISPLAY_SCALE,
        y: (e.clientY - rect.top) / DISPLAY_SCALE
      };
    };
    const startDraw = (pos) => {
      this.isDrawing = true;
      this.lastPos = pos;
      this.drawDot(pos.x, pos.y);
    };
    const moveDraw = (pos) => {
      if (!this.isDrawing || !this.lastPos) return;
      this.drawLine(this.lastPos.x, this.lastPos.y, pos.x, pos.y);
      this.lastPos = pos;
    };
    const endDraw = () => {
      this.isDrawing = false;
      this.lastPos = null;
    };
    this.canvas.addEventListener("mousedown", (e) => {
      e.preventDefault();
      startDraw(getCanvasPos(e));
    });
    this.canvas.addEventListener("mousemove", (e) => {
      moveDraw(getCanvasPos(e));
    });
    this.canvas.addEventListener("mouseup", endDraw);
    this.canvas.addEventListener("mouseleave", endDraw);
    this.canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      if (e.touches.length === 1) {
        startDraw(getCanvasPos(e.touches[0]));
      }
    }, { passive: false });
    this.canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      if (e.touches.length === 1) {
        moveDraw(getCanvasPos(e.touches[0]));
      }
    }, { passive: false });
    this.canvas.addEventListener("touchend", endDraw);
  }
  drawDot(x, y) {
    if (!this.ctx) return;
    this.ctx.fillStyle = this.isErasing ? "#000000" : "#ffffff";
    this.ctx.beginPath();
    this.ctx.arc(x, y, this.brushSize / 2, 0, Math.PI * 2);
    this.ctx.fill();
  }
  drawLine(x1, y1, x2, y2) {
    if (!this.ctx) return;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(dist / 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t;
      this.drawDot(x, y);
    }
  }
};

// app/javascript/drawing/preset_storage.ts
var STORAGE_KEY = "drawing-app-user-presets";
var PresetStorage = class {
  constructor() {
    this.presets = [];
    this.load();
  }
  getAll() {
    return [...this.presets];
  }
  save(name, settings, color, presetType, customBrushData) {
    const preset = {
      id: this.generateId(),
      name,
      settings: { ...settings },
      color,
      presetType,
      customBrushData: customBrushData ? { ...customBrushData } : null,
      createdAt: Date.now()
    };
    this.presets.push(preset);
    this.persist();
    return preset;
  }
  rename(id, newName) {
    const preset = this.presets.find((p) => p.id === id);
    if (!preset) return false;
    preset.name = newName;
    this.persist();
    return true;
  }
  delete(id) {
    const idx = this.presets.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    this.presets.splice(idx, 1);
    this.persist();
    return true;
  }
  getById(id) {
    return this.presets.find((p) => p.id === id) || null;
  }
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.presets = JSON.parse(raw);
      }
    } catch {
      this.presets = [];
    }
  }
  persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.presets));
    } catch (e) {
      console.error("[PresetStorage] Failed to save:", e);
    }
  }
  generateId() {
    return `preset_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }
};

// app/javascript/drawing/index.ts
var DrawingApp = class {
  constructor() {
    this.realtimeSync = null;
    this.relayManager = null;
    this.chatPanel = null;
    this.catchMindManager = null;
    this.drawingEnabled = true;
    this.currentPreset = "default";
    this.currentCustomBrushData = null;
    this.brushSettings = {
      size: 12,
      opacity: 0.8,
      flow: 1,
      spacing: 0.15,
      hardness: 0.8,
      jitter: 0,
      smoothing: 2,
      symmetry: "none",
      texture: null,
      textureType: "none",
      textureStrength: 0.5,
      customBrushImage: null
    };
    this.primaryColor = "#000000";
    this.shapeType = "rectangle";
    this.spacePressed = false;
    this.canvasWidth = 2048;
    this.canvasHeight = 2048;
    this.roomCode = "";
    this.storage = new DrawingStorage();
    this.visibilityHandler = null;
    this.beforeUnloadHandler = null;
  }
  init(container) {
    const displayCanvas = container.querySelector("#drawing-canvas");
    const toolbarEl = container.querySelector("#drawing-toolbar");
    const layerPanelEl = container.querySelector("#drawing-layers");
    const propertiesBarEl = container.querySelector("#drawing-properties");
    const colorPickerEl = container.querySelector("#drawing-color-picker");
    if (!displayCanvas) return;
    this.displayCanvas = displayCanvas;
    this.transformManager = new TransformManager();
    this.layerManager = new LayerManager(this.canvasWidth, this.canvasHeight);
    this.canvasEngine = new CanvasEngine(displayCanvas, this.layerManager, this.transformManager, this.canvasWidth, this.canvasHeight);
    this.brushEngine = new BrushEngine();
    this.textureManager = new TextureManager();
    this.brushEngine.setTextureManager(this.textureManager);
    this.customBrushEditor = new CustomBrushEditor();
    this.presetStorage = new PresetStorage();
    this.stabilizer = new Stabilizer();
    this.historyManager = new HistoryManager();
    this.symmetryEngine = new SymmetryEngine();
    this.shapeDetector = new ShapeDetector();
    this.selectionManager = new SelectionManager();
    this.exportManager = new ExportManager(this.canvasEngine, this.layerManager);
    if (colorPickerEl) {
      this.colorPicker = new ColorPicker(colorPickerEl);
      this.colorPicker.setColor(this.primaryColor);
      this.colorPicker.onChange((color) => {
        this.primaryColor = color;
      });
    }
    this.currentTool = createTool("brush");
    if (toolbarEl && layerPanelEl && propertiesBarEl) {
      this.toolbarUI = new ToolbarUI(toolbarEl, layerPanelEl, propertiesBarEl, {
        onToolChange: (tool) => this.setTool(tool),
        onBrushSettingsChange: (settings) => {
          Object.assign(this.brushSettings, settings);
          if (this.brushCursor) this.brushCursor.updateBrushSettings(this.brushSettings);
        },
        onPresetChange: (preset) => this.applyBrushPreset(preset),
        onShapeTypeChange: (shape) => {
          this.shapeType = shape;
        },
        onSymmetryChange: (mode) => this.symmetryEngine.setMode(mode),
        onSmoothingChange: (level) => this.stabilizer.setLevel(level),
        onUndo: () => {
          this.historyManager.undo();
          this.canvasEngine.requestRender();
          this.updateUI();
        },
        onRedo: () => {
          this.historyManager.redo();
          this.canvasEngine.requestRender();
          this.updateUI();
        },
        onAddLayer: () => {
          this.layerManager.addLayer();
          this.updateUI();
        },
        onRemoveLayer: () => {
          this.layerManager.removeLayer(this.layerManager.getActiveLayerId());
          this.updateUI();
        },
        onDuplicateLayer: () => {
          this.layerManager.duplicateLayer(this.layerManager.getActiveLayerId());
          this.updateUI();
        },
        onMoveLayerUp: () => {
          this.layerManager.moveLayer(this.layerManager.getActiveLayerId(), "up");
          this.updateUI();
        },
        onMoveLayerDown: () => {
          this.layerManager.moveLayer(this.layerManager.getActiveLayerId(), "down");
          this.updateUI();
        },
        onMergeDown: () => {
          this.layerManager.mergeDown(this.layerManager.getActiveLayerId());
          this.updateUI();
        },
        onClearLayer: () => {
          this.layerManager.clearLayer(this.layerManager.getActiveLayerId());
          this.canvasEngine.requestRender();
        },
        onSelectLayer: (id) => {
          this.layerManager.setActiveLayer(id);
          this.updateUI();
        },
        onLayerVisibility: (id, visible) => {
          this.layerManager.setLayerVisibility(id, visible);
          this.canvasEngine.requestRender();
          this.updateUI();
        },
        onLayerOpacity: (id, opacity) => {
          this.layerManager.setLayerOpacity(id, opacity);
          this.canvasEngine.requestRender();
        },
        onExportPNG: () => this.exportManager.exportPNG(),
        onExportSVG: () => this.exportManager.downloadSVG(),
        onResetView: () => {
          this.transformManager.resetView(this.canvasWidth, this.canvasHeight);
        },
        onZoomIn: () => {
          const cw = displayCanvas.width / 2;
          const ch = displayCanvas.height / 2;
          this.transformManager.zoom(-1, cw, ch);
        },
        onZoomOut: () => {
          const cw = displayCanvas.width / 2;
          const ch = displayCanvas.height / 2;
          this.transformManager.zoom(1, cw, ch);
        },
        onTextureChange: (type) => {
          this.brushSettings.textureType = type;
          if (type === "none") {
            this.brushSettings.textureStrength = 0;
          } else if (this.brushSettings.textureStrength === 0) {
            this.brushSettings.textureStrength = 0.5;
          }
        },
        onTextureStrengthChange: (strength) => {
          this.brushSettings.textureStrength = strength;
        },
        onCustomBrushEdit: () => {
          this.customBrushEditor.open(
            (data) => this.applyCustomBrush(data),
            () => this.clearCustomBrush(),
            this.currentCustomBrushData?.dataURL
          );
        },
        onSavePreset: () => this.saveCurrentAsPreset(),
        onLoadPreset: (id) => this.loadSavedPreset(id),
        onDeletePreset: (id) => this.deleteSavedPreset(id)
      }, this.brushSettings);
      this.toolbarUI.updateSavedPresets(this.presetStorage.getAll());
    }
    this.layerManager.onChange(() => {
      this.canvasEngine.requestRender();
      this.updateUI();
    });
    this.historyManager.onChange(() => {
      this.updateUI();
      if (this.roomCode) {
        this.storage.scheduleSave(this.roomCode, () => this.getState());
      }
    });
    this.transformManager.onChange(() => this.updateUI());
    this.setupCanvasEvents();
    this.setupKeyboardShortcuts();
    this.setupMobileGestures();
    this.resizeCanvas();
    window.addEventListener("resize", () => this.resizeCanvas());
    this.brushCursor = new BrushCursor(this.canvasEngine, this.transformManager, displayCanvas);
    this.brushCursor.updateBrushSettings(this.brushSettings);
    this.updateUI();
    this.transformManager.fitToScreen(this.canvasWidth, this.canvasHeight, displayCanvas.width, displayCanvas.height);
    const pathMatch = window.location.pathname.match(/\/drawing\/room\/([^/]+)/);
    this.roomCode = pathMatch ? pathMatch[1] : "";
    if (this.roomCode) {
      this.initPersistence();
      const userId = container.getAttribute("data-user-id") || "";
      const userName = container.getAttribute("data-user-name") || "";
      const hostId = container.getAttribute("data-host-id") || "";
      if (userId) {
        this.realtimeSync = new RealtimeSync(
          this.roomCode,
          this.canvasEngine,
          this.canvasWidth,
          this.canvasHeight,
          userId,
          userName
        );
        const isHost = userId === hostId;
        const userIdNum = parseInt(userId, 10);
        this.relayManager = new RelayManager(
          this.roomCode,
          userIdNum,
          userName,
          isHost,
          (enabled) => {
            this.drawingEnabled = enabled;
          }
        );
        const channel = this.realtimeSync.getChannel();
        if (channel) {
          this.relayManager.bindToChannel(channel);
        }
        this.chatPanel = new ChatPanel(this.roomCode, userIdNum, userName);
        if (channel) {
          this.chatPanel.bindToChannel(channel);
        }
        this.catchMindManager = new CatchMindManager(
          this.roomCode,
          userIdNum,
          userName,
          isHost,
          (enabled) => {
            this.drawingEnabled = enabled;
          }
        );
        if (channel) {
          this.catchMindManager.bindToChannel(channel);
        }
        this.catchMindManager.setChatPanel(this.chatPanel);
        if (isHost) {
          this.setupGameModeDropdown();
        }
      }
    }
  }
  setTool(type) {
    this.currentTool = createTool(type);
    if (this.toolbarUI) this.toolbarUI.setActiveTool(type);
    if (this.brushCursor) {
      this.brushCursor.setEnabled(type === "brush" || type === "eraser");
    }
  }
  applyBrushPreset(presetType) {
    this.currentPreset = presetType;
    const preset = getPreset(presetType);
    this.brushSettings = applyPreset(this.brushSettings, preset);
    this.brushEngine.setPreset(presetType);
    if (this.brushCursor) this.brushCursor.updateBrushSettings(this.brushSettings);
    if (this.toolbarUI) this.toolbarUI.setActivePreset(presetType);
  }
  getToolContext() {
    return {
      layerManager: this.layerManager,
      canvasEngine: this.canvasEngine,
      historyManager: this.historyManager,
      brushEngine: this.brushEngine,
      stabilizer: this.stabilizer,
      symmetryEngine: this.symmetryEngine,
      shapeDetector: this.shapeDetector,
      transformManager: this.transformManager,
      brushSettings: this.brushSettings,
      primaryColor: this.primaryColor,
      shapeType: this.shapeType,
      onColorPicked: (color) => {
        this.primaryColor = color;
        if (this.colorPicker) this.colorPicker.setColor(color);
      }
    };
  }
  setupCanvasEvents() {
    const canvas = this.displayCanvas;
    let isPointerDown = false;
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      isPointerDown = true;
      if (this.spacePressed || e.button === 1) {
        this.transformManager.startPan(e.clientX, e.clientY);
        return;
      }
      if (!this.drawingEnabled) return;
      const rect = canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const canvasPos = this.transformManager.screenToCanvas(screenX, screenY);
      const point = {
        x: canvasPos.x,
        y: canvasPos.y,
        pressure: e.pressure || 0.5,
        tiltX: e.tiltX || 0,
        tiltY: e.tiltY || 0,
        timestamp: e.timeStamp
      };
      if (this.brushCursor) this.brushCursor.setDrawing(true);
      this.currentTool.onPointerDown(point, this.getToolContext());
    });
    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const canvasPos = this.transformManager.screenToCanvas(screenX, screenY);
      if (this.realtimeSync) {
        this.realtimeSync.updateLocalCursor(canvasPos.x, canvasPos.y);
      }
      if (!isPointerDown) return;
      if (this.spacePressed || this.transformManager.getIsPanning()) {
        this.transformManager.movePan(e.clientX, e.clientY);
        return;
      }
      const point = {
        x: canvasPos.x,
        y: canvasPos.y,
        pressure: e.pressure || 0.5,
        tiltX: e.tiltX || 0,
        tiltY: e.tiltY || 0,
        timestamp: e.timeStamp
      };
      this.currentTool.onPointerMove(point, this.getToolContext());
    });
    canvas.addEventListener("pointerup", (e) => {
      if (!isPointerDown) return;
      isPointerDown = false;
      if (this.transformManager.getIsPanning()) {
        this.transformManager.endPan();
        if (this.brushCursor) this.brushCursor.setDrawing(false);
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const canvasPos = this.transformManager.screenToCanvas(screenX, screenY);
      const point = {
        x: canvasPos.x,
        y: canvasPos.y,
        pressure: e.pressure || 0.5,
        tiltX: e.tiltX || 0,
        tiltY: e.tiltY || 0,
        timestamp: e.timeStamp
      };
      if (this.realtimeSync && this.currentTool.type === "brush") {
        const strokePoints = this.brushEngine.getStrokePoints();
        if (strokePoints.length > 0) {
          this.realtimeSync.broadcastStroke(strokePoints, this.brushSettings, this.primaryColor, this.currentPreset);
        }
      }
      this.currentTool.onPointerUp(point, this.getToolContext());
      if (this.brushCursor) this.brushCursor.setDrawing(false);
    });
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      this.transformManager.zoom(e.deltaY, screenX, screenY);
    }, { passive: false });
    let lastTouches = [];
    canvas.addEventListener("touchstart", (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        lastTouches = Array.from(e.touches);
        this.transformManager.startPinch(
          { x: e.touches[0].clientX, y: e.touches[0].clientY },
          { x: e.touches[1].clientX, y: e.touches[1].clientY }
        );
      }
    }, { passive: false });
    canvas.addEventListener("touchmove", (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        this.transformManager.movePinch(
          { x: e.touches[0].clientX, y: e.touches[0].clientY },
          { x: e.touches[1].clientX, y: e.touches[1].clientY }
        );
      }
    }, { passive: false });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  setupKeyboardShortcuts() {
    document.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.code === "Space") {
        e.preventDefault();
        this.spacePressed = true;
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        if (e.code === "KeyZ" && !e.shiftKey) {
          e.preventDefault();
          this.historyManager.undo();
          this.canvasEngine.requestRender();
        } else if (e.code === "KeyZ" && e.shiftKey || e.code === "KeyY") {
          e.preventDefault();
          this.historyManager.redo();
          this.canvasEngine.requestRender();
        } else if (e.code === "Equal") {
          e.preventDefault();
          const cw = this.displayCanvas.width / 2;
          const ch = this.displayCanvas.height / 2;
          this.transformManager.zoom(-1, cw, ch);
        } else if (e.code === "Minus") {
          e.preventDefault();
          const cw = this.displayCanvas.width / 2;
          const ch = this.displayCanvas.height / 2;
          this.transformManager.zoom(1, cw, ch);
        } else if (e.code === "Digit0") {
          e.preventDefault();
          this.transformManager.fitToScreen(this.canvasWidth, this.canvasHeight, this.displayCanvas.width, this.displayCanvas.height);
        }
        return;
      }
      switch (e.code) {
        case "KeyB":
          this.setTool("brush");
          break;
        case "KeyE":
          this.setTool("eraser");
          break;
        case "KeyS":
          this.setTool("shape");
          break;
        case "KeyG":
          this.setTool("fill");
          break;
        case "KeyI":
          this.setTool("eyedropper");
          break;
        case "KeyM":
          this.setTool("select");
          break;
        case "BracketLeft":
          this.brushSettings.size = Math.max(1, this.brushSettings.size - 5);
          this.updateUI();
          break;
        case "BracketRight":
          this.brushSettings.size = Math.min(200, this.brushSettings.size + 5);
          this.updateUI();
          break;
      }
    });
    document.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        this.spacePressed = false;
      }
    });
  }
  setupMobileGestures() {
    const canvas = this.displayCanvas;
    let touchStartCount = 0;
    let touchStartTime = 0;
    canvas.addEventListener("touchstart", (e) => {
      if (e.touches.length === 3) {
        e.preventDefault();
        touchStartCount = 3;
        touchStartTime = Date.now();
      }
    }, { passive: false });
    canvas.addEventListener("touchend", (e) => {
      if (touchStartCount === 3 && Date.now() - touchStartTime < 400) {
        this.historyManager.undo();
        this.canvasEngine.requestRender();
        this.updateUI();
        touchStartCount = 0;
      }
    });
  }
  resizeCanvas() {
    const container = this.displayCanvas.parentElement;
    const rect = container.getBoundingClientRect();
    this.canvasEngine.resizeDisplay(rect.width, rect.height);
  }
  updateUI() {
    if (!this.toolbarUI) return;
    const layers = this.layerManager.getLayers().map((l) => ({
      id: l.id,
      name: l.name,
      visible: l.visible,
      opacity: l.opacity,
      locked: l.locked
    }));
    this.toolbarUI.updateLayerPanel(layers, this.layerManager.getActiveLayerId());
    this.toolbarUI.updateHistoryButtons(this.historyManager.canUndo(), this.historyManager.canRedo());
    this.toolbarUI.updateZoomLevel(this.transformManager.getScalePercent());
  }
  async initPersistence() {
    try {
      await this.storage.open();
      const saved = await this.storage.loadState(this.roomCode);
      if (saved) {
        await this.restoreState(saved);
      }
      this.visibilityHandler = () => {
        if (document.hidden && this.storage.isDirty()) {
          this.storage.saveNow(this.roomCode, () => this.getState());
        }
      };
      document.addEventListener("visibilitychange", this.visibilityHandler);
      this.beforeUnloadHandler = (e) => {
        if (this.storage.isDirty()) {
          this.storage.saveNow(this.roomCode, () => this.getState());
          e.preventDefault();
          e.returnValue = "";
        }
      };
      window.addEventListener("beforeunload", this.beforeUnloadHandler);
      this.storage.onStatusChange((status) => {
        const el = document.getElementById("drawing-save-status");
        if (!el) return;
        switch (status) {
          case "saved":
            el.textContent = "\u2713 \uC800\uC7A5\uB428";
            el.className = "text-xs text-green-400 font-medium";
            break;
          case "saving":
            el.textContent = "\u21BB \uC800\uC7A5 \uC911...";
            el.className = "text-xs text-yellow-400 font-medium animate-pulse";
            break;
          case "dirty":
            el.textContent = "\u25CF \uBCC0\uACBD\uB428";
            el.className = "text-xs text-orange-400 font-medium";
            break;
        }
      });
    } catch (e) {
      console.error("[DrawingApp] Persistence init failed:", e);
    }
  }
  getState() {
    const layers = this.layerManager.getLayers().map((layer) => {
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = this.canvasWidth;
      tempCanvas.height = this.canvasHeight;
      const ctx = tempCanvas.getContext("2d");
      ctx.drawImage(layer.canvas, 0, 0);
      const imageDataURL = tempCanvas.toDataURL("image/png");
      return {
        id: layer.id,
        name: layer.name,
        opacity: layer.opacity,
        blendMode: layer.blendMode,
        visible: layer.visible,
        imageDataURL
      };
    });
    return {
      layers,
      activeLayerId: this.layerManager.getActiveLayerId(),
      viewTransform: this.transformManager.getTransform(),
      brushSettings: { ...this.brushSettings },
      primaryColor: this.primaryColor,
      savedAt: Date.now()
    };
  }
  async restoreState(data) {
    if (!data.layers || data.layers.length === 0) return;
    const existingLayers = this.layerManager.getLayers();
    existingLayers.forEach((l) => {
      if (existingLayers.length > 1) {
        this.layerManager.removeLayer(l.id);
      }
    });
    for (let i = 0; i < data.layers.length; i++) {
      const layerData = data.layers[i];
      const layer = i === 0 ? this.layerManager.getLayers()[0] : this.layerManager.addLayer(layerData.name);
      if (!layer) continue;
      this.layerManager.setLayerOpacity(layer.id, layerData.opacity);
      this.layerManager.setLayerVisibility(layer.id, layerData.visible);
      if (layerData.imageDataURL) {
        await new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            const ctx = layer.canvas.getContext("2d");
            ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
            ctx.drawImage(img, 0, 0);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = layerData.imageDataURL;
        });
      }
    }
    if (data.activeLayerId) {
      this.layerManager.setActiveLayer(data.activeLayerId);
    }
    if (data.brushSettings) {
      Object.assign(this.brushSettings, data.brushSettings);
    }
    if (data.primaryColor) {
      this.primaryColor = data.primaryColor;
      if (this.colorPicker) this.colorPicker.setColor(data.primaryColor);
    }
    this.canvasEngine.requestRender();
    this.updateUI();
  }
  async applyCustomBrush(data) {
    this.currentCustomBrushData = data;
    this.brushSettings.customBrushImage = data.dataURL;
    await this.brushEngine.setCustomBrush(data.dataURL);
    if (this.toolbarUI) this.toolbarUI.setCustomBrushActive(true);
  }
  async clearCustomBrush() {
    this.currentCustomBrushData = null;
    this.brushSettings.customBrushImage = null;
    await this.brushEngine.setCustomBrush(null);
    if (this.toolbarUI) this.toolbarUI.setCustomBrushActive(false);
  }
  saveCurrentAsPreset() {
    const name = prompt("\uD504\uB9AC\uC14B \uC774\uB984:");
    if (!name || !name.trim()) return;
    this.presetStorage.save(
      name.trim(),
      this.brushSettings,
      this.primaryColor,
      this.currentPreset,
      this.currentCustomBrushData
    );
    if (this.toolbarUI) {
      this.toolbarUI.updateSavedPresets(this.presetStorage.getAll());
    }
  }
  async loadSavedPreset(id) {
    const preset = this.presetStorage.getById(id);
    if (!preset) return;
    this.currentPreset = preset.presetType;
    this.brushEngine.setPreset(preset.presetType);
    this.brushSettings = { ...preset.settings };
    this.primaryColor = preset.color;
    if (this.colorPicker) this.colorPicker.setColor(preset.color);
    if (preset.customBrushData) {
      await this.applyCustomBrush(preset.customBrushData);
    } else {
      await this.clearCustomBrush();
    }
    if (this.brushCursor) this.brushCursor.updateBrushSettings(this.brushSettings);
    if (this.toolbarUI) {
      this.toolbarUI.setActivePreset(preset.presetType);
      this.toolbarUI.updateBrushSettings(this.brushSettings);
    }
  }
  deleteSavedPreset(id) {
    this.presetStorage.delete(id);
    if (this.toolbarUI) {
      this.toolbarUI.updateSavedPresets(this.presetStorage.getAll());
    }
  }
  setupGameModeDropdown() {
    const startBtn = document.getElementById("relay-start-btn");
    const stopBtn = document.getElementById("relay-stop-btn");
    if (!startBtn) return;
    const newBtn = startBtn.cloneNode(true);
    startBtn.parentNode?.replaceChild(newBtn, startBtn);
    newBtn.id = "relay-start-btn";
    newBtn.classList.remove("hidden");
    newBtn.classList.add("flex");
    newBtn.addEventListener("click", () => {
      this.showGameModeDropdown(newBtn);
    });
    if (stopBtn) {
      const newStopBtn = stopBtn.cloneNode(true);
      stopBtn.parentNode?.replaceChild(newStopBtn, stopBtn);
      newStopBtn.id = "relay-stop-btn";
      newStopBtn.addEventListener("click", () => {
        if (this.catchMindManager?.isActive()) {
          this.catchMindManager.stopGame();
        } else {
          this.relayManager?.stopRelay();
        }
      });
    }
  }
  showGameModeDropdown(anchorEl) {
    const existingDropdown = document.getElementById("game-mode-dropdown");
    if (existingDropdown) {
      existingDropdown.remove();
      return;
    }
    const dropdown = document.createElement("div");
    dropdown.id = "game-mode-dropdown";
    dropdown.className = "absolute top-12 right-0 bg-gray-800 border border-gray-700 rounded-lg p-4 shadow-xl z-50";
    dropdown.style.minWidth = "240px";
    dropdown.innerHTML = `
      <div class="text-white text-sm font-bold mb-3">\uAC8C\uC784 \uBAA8\uB4DC \uC120\uD0DD</div>
      <div class="mb-3">
        <select id="game-mode-select" class="w-full bg-gray-700 text-white text-sm rounded px-2 py-1.5 border border-gray-600">
          <option value="relay">\u{1F3A8} \uB9B4\uB808\uC774 \uADF8\uB9AC\uAE30</option>
          <option value="catchmind">\u{1F9E0} \uCE90\uCE58\uB9C8\uC778\uB4DC</option>
        </select>
      </div>

      <!-- Relay settings -->
      <div id="relay-settings" class="">
        <div class="mb-3">
          <label class="text-gray-400 text-xs block mb-1">\uD134 \uC2DC\uAC04</label>
          <select id="game-turn-duration" class="w-full bg-gray-700 text-white text-sm rounded px-2 py-1.5 border border-gray-600">
            <option value="15">15\uCD08</option>
            <option value="30" selected>30\uCD08</option>
            <option value="60">60\uCD08</option>
          </select>
        </div>
        <div class="mb-3">
          <label class="text-gray-400 text-xs block mb-1">\uB77C\uC6B4\uB4DC \uC218</label>
          <select id="game-max-rounds" class="w-full bg-gray-700 text-white text-sm rounded px-2 py-1.5 border border-gray-600">
            <option value="1">1 \uB77C\uC6B4\uB4DC</option>
            <option value="2">2 \uB77C\uC6B4\uB4DC</option>
            <option value="3" selected>3 \uB77C\uC6B4\uB4DC</option>
            <option value="4">4 \uB77C\uC6B4\uB4DC</option>
            <option value="5">5 \uB77C\uC6B4\uB4DC</option>
          </select>
        </div>
      </div>

      <!-- Catch Mind settings -->
      <div id="catchmind-settings" class="hidden">
        <div class="mb-3">
          <label class="text-gray-400 text-xs block mb-1">\uC81C\uD55C \uC2DC\uAC04</label>
          <select id="catchmind-duration" class="w-full bg-gray-700 text-white text-sm rounded px-2 py-1.5 border border-gray-600">
            <option value="60">60\uCD08</option>
            <option value="90" selected>90\uCD08</option>
            <option value="120">120\uCD08</option>
          </select>
        </div>
        <div class="mb-3">
          <label class="text-gray-400 text-xs block mb-1">\uB77C\uC6B4\uB4DC \uC218</label>
          <select id="catchmind-rounds" class="w-full bg-gray-700 text-white text-sm rounded px-2 py-1.5 border border-gray-600">
            ${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}" ${i + 1 === 3 ? "selected" : ""}>${i + 1} \uB77C\uC6B4\uB4DC</option>`).join("")}
          </select>
        </div>
      </div>

      <button id="game-start-btn" class="w-full bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-lg py-2 transition-colors">
        \uC2DC\uC791\uD558\uAE30
      </button>
    `;
    anchorEl.parentElement.style.position = "relative";
    anchorEl.parentElement.appendChild(dropdown);
    const modeSelect = document.getElementById("game-mode-select");
    const relaySettings = document.getElementById("relay-settings");
    const catchmindSettings = document.getElementById("catchmind-settings");
    modeSelect.addEventListener("change", () => {
      const mode = modeSelect.value;
      relaySettings.classList.toggle("hidden", mode !== "relay");
      catchmindSettings.classList.toggle("hidden", mode !== "catchmind");
    });
    document.getElementById("game-start-btn")?.addEventListener("click", () => {
      const mode = modeSelect.value;
      dropdown.remove();
      if (mode === "relay") {
        const duration = parseInt(document.getElementById("game-turn-duration").value, 10);
        const rounds = parseInt(document.getElementById("game-max-rounds").value, 10);
        this.relayManager?.startRelay({ turnDuration: duration, maxRounds: rounds });
      } else {
        const duration = parseInt(document.getElementById("catchmind-duration").value, 10);
        const rounds = parseInt(document.getElementById("catchmind-rounds").value, 10);
        this.catchMindManager?.startGame(duration, rounds);
      }
    });
    const closeHandler = (e) => {
      if (!dropdown.contains(e.target) && e.target !== anchorEl) {
        dropdown.remove();
        document.removeEventListener("click", closeHandler);
      }
    };
    setTimeout(() => document.addEventListener("click", closeHandler), 0);
  }
  async saveToCloud() {
    if (!this.roomCode) return false;
    const statusEl = document.getElementById("drawing-save-status");
    if (statusEl) {
      statusEl.textContent = "\u2601 \uC5C5\uB85C\uB4DC \uC911...";
      statusEl.className = "text-xs text-blue-400 font-medium animate-pulse";
    }
    try {
      const compositeCanvas = document.createElement("canvas");
      compositeCanvas.width = this.canvasWidth;
      compositeCanvas.height = this.canvasHeight;
      const ctx = compositeCanvas.getContext("2d");
      const layers = this.layerManager.getLayers();
      for (const layer of layers) {
        if (!layer.visible) continue;
        ctx.globalAlpha = layer.opacity;
        ctx.globalCompositeOperation = layer.blendMode;
        ctx.drawImage(layer.canvas, 0, 0);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      const blob = await new Promise((resolve) => {
        compositeCanvas.toBlob((b) => resolve(b), "image/png");
      });
      const layersMeta = layers.map((l) => ({
        id: l.id,
        name: l.name,
        opacity: l.opacity,
        blendMode: l.blendMode,
        visible: l.visible
      }));
      const formData = new FormData();
      formData.append("canvas_image", blob, "canvas.png");
      formData.append("layers_json", JSON.stringify(layersMeta));
      const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "";
      const response = await fetch(`/drawing/room/${this.roomCode}/save`, {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
        body: formData
      });
      const result = await response.json();
      if (result.success) {
        if (statusEl) {
          statusEl.textContent = "\u2601 \uD074\uB77C\uC6B0\uB4DC \uC800\uC7A5\uB428";
          statusEl.className = "text-xs text-green-400 font-medium";
        }
        return true;
      } else {
        throw new Error(result.error || "Save failed");
      }
    } catch (e) {
      console.error("[DrawingApp] Cloud save failed:", e);
      if (statusEl) {
        statusEl.textContent = "\u2601 \uC800\uC7A5 \uC2E4\uD328";
        statusEl.className = "text-xs text-red-400 font-medium";
      }
      return false;
    }
  }
  async loadFromCloud() {
    if (!this.roomCode) return false;
    const statusEl = document.getElementById("drawing-save-status");
    if (statusEl) {
      statusEl.textContent = "\u2601 \uBD88\uB7EC\uC624\uB294 \uC911...";
      statusEl.className = "text-xs text-blue-400 font-medium animate-pulse";
    }
    try {
      const response = await fetch(`/drawing/room/${this.roomCode}/load`);
      if (!response.ok) {
        if (response.status === 404) {
          if (statusEl) {
            statusEl.textContent = "\uC800\uC7A5\uB41C \uB370\uC774\uD130 \uC5C6\uC74C";
            statusEl.className = "text-xs text-gray-400 font-medium";
          }
          return false;
        }
        throw new Error("Load failed");
      }
      const data = await response.json();
      if (!data.canvas_url) return false;
      await new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const activeLayer = this.layerManager.getActiveLayer();
          if (activeLayer) {
            const ctx = activeLayer.canvas.getContext("2d");
            ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
            ctx.drawImage(img, 0, 0);
          }
          this.canvasEngine.requestRender();
          resolve();
        };
        img.onerror = () => resolve();
        img.src = data.canvas_url;
      });
      if (statusEl) {
        statusEl.textContent = "\u2601 \uBD88\uB7EC\uC634";
        statusEl.className = "text-xs text-green-400 font-medium";
      }
      return true;
    } catch (e) {
      console.error("[DrawingApp] Cloud load failed:", e);
      if (statusEl) {
        statusEl.textContent = "\uBD88\uB7EC\uC624\uAE30 \uC2E4\uD328";
        statusEl.className = "text-xs text-red-400 font-medium";
      }
      return false;
    }
  }
  destroy() {
    if (this.visibilityHandler) {
      document.removeEventListener("visibilitychange", this.visibilityHandler);
    }
    if (this.beforeUnloadHandler) {
      window.removeEventListener("beforeunload", this.beforeUnloadHandler);
    }
    if (this.roomCode && this.storage.isDirty()) {
      this.storage.saveNow(this.roomCode, () => this.getState());
    }
    if (this.catchMindManager) {
      this.catchMindManager.destroy();
    }
    if (this.chatPanel) {
      this.chatPanel.destroy();
    }
    if (this.relayManager) {
      this.relayManager.destroy();
    }
    if (this.realtimeSync) {
      this.realtimeSync.destroy();
    }
    if (this.brushCursor) {
      this.brushCursor.destroy();
    }
    this.storage.destroy();
    this.canvasEngine.destroy();
  }
};
function initDrawingApp() {
  const container = document.getElementById("drawing-app-container");
  if (!container) return;
  if (window.__drawingApp) {
    window.__drawingApp.destroy();
    window.__drawingApp = null;
  }
  const app = new DrawingApp();
  app.init(container);
  window.__drawingApp = app;
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initDrawingApp);
} else {
  initDrawingApp();
}
document.addEventListener("turbo:load", initDrawingApp);

// app/javascript/app_transitions.ts
var initialized = false;
function initTransitions() {
  if (initialized) return;
  initialized = true;
  const style = document.createElement("style");
  style.textContent = `
    @keyframes appFadeIn {
      from { opacity: 0; transform: translateY(3px); }
      to { opacity: 1; transform: translateY(0); }
    }
    #app-content.app-entering {
      animation: appFadeIn 150ms ease-out forwards;
    }
  `;
  document.head.appendChild(style);
  document.addEventListener("turbo:load", () => {
    const content = document.getElementById("app-content");
    if (!content) return;
    content.classList.add("app-entering");
    setTimeout(() => content.classList.remove("app-entering"), 160);
    updateActiveTab();
  });
}
function updateActiveTab() {
  const tabs = document.querySelectorAll(".bottom-tab-item");
  if (!tabs.length) return;
  const currentPath = window.location.pathname;
  tabs.forEach((tab) => {
    const href = tab.getAttribute("href") || "";
    const isActive = currentPath === href || href !== "/main" && href !== "/" && currentPath.startsWith(href);
    tab.classList.toggle("active", isActive);
  });
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTransitions);
} else {
  initTransitions();
}

// app/javascript/controllers/modal_controller.ts
var modal_controller_default = class extends Controller {
  static {
    this.targets = ["container"];
  }
  open() {
    this.containerTarget.classList.remove("hidden");
    document.body.classList.add("overflow-hidden");
  }
  close() {
    this.containerTarget.classList.add("hidden");
    document.body.classList.remove("overflow-hidden");
  }
  // ESC 키로 모달 닫기
  connect() {
    this.handleKeydown = this.handleKeydown.bind(this);
    document.addEventListener("keydown", this.handleKeydown);
  }
  disconnect() {
    document.removeEventListener("keydown", this.handleKeydown);
  }
  handleKeydown(event) {
    if (event.key === "Escape" && !this.containerTarget.classList.contains("hidden")) {
      this.close();
    }
  }
};

// app/javascript/application.ts
console.log("[Application] Loading application.js...");
var application = Application.start();
application.debug = false;
window.Stimulus = application;
application.register("modal", modal_controller_default);
export {
  application
};
/*! Bundled license information:

pusher-js/dist/web/pusher.js:
  (*!
   * Pusher JavaScript Library v8.4.0
   * https://pusher.com/
   *
   * Copyright 2020, Pusher
   * Released under the MIT licence.
   *)

@hotwired/turbo/dist/turbo.es2017-esm.js:
  (*!
  Turbo 8.0.19
  Copyright © 2025 37signals LLC
   *)
*/
//# sourceMappingURL=/assets/application.js.map
