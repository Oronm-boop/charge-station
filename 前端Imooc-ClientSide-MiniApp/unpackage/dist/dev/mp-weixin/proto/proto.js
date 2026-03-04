"use strict";
const common_vendor = require("../common/vendor.js");
const $Reader = common_vendor.minimal.Reader, $Writer = common_vendor.minimal.Writer, $util = common_vendor.minimal.util;
const $root = common_vendor.minimal.roots["default"] || (common_vendor.minimal.roots["default"] = {});
const imooc = $root.imooc = (() => {
  const imooc2 = {};
  imooc2.ChargingCmd = function() {
    function ChargingCmd(properties) {
      if (properties) {
        for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
          if (properties[keys[i]] != null)
            this[keys[i]] = properties[keys[i]];
      }
    }
    ChargingCmd.prototype.cmd = "";
    ChargingCmd.create = function create(properties) {
      return new ChargingCmd(properties);
    };
    ChargingCmd.encode = function encode(message, writer) {
      if (!writer)
        writer = $Writer.create();
      if (message.cmd != null && Object.hasOwnProperty.call(message, "cmd"))
        writer.uint32(
          /* id 1, wireType 2 =*/
          10
        ).string(message.cmd);
      return writer;
    };
    ChargingCmd.encodeDelimited = function encodeDelimited(message, writer) {
      return this.encode(message, writer).ldelim();
    };
    ChargingCmd.decode = function decode(reader, length) {
      if (!(reader instanceof $Reader))
        reader = $Reader.create(reader);
      let end = length === void 0 ? reader.len : reader.pos + length, message = new $root.imooc.ChargingCmd();
      while (reader.pos < end) {
        let tag = reader.uint32();
        switch (tag >>> 3) {
          case 1: {
            message.cmd = reader.string();
            break;
          }
          default:
            reader.skipType(tag & 7);
            break;
        }
      }
      return message;
    };
    ChargingCmd.decodeDelimited = function decodeDelimited(reader) {
      if (!(reader instanceof $Reader))
        reader = new $Reader(reader);
      return this.decode(reader, reader.uint32());
    };
    ChargingCmd.verify = function verify(message) {
      if (typeof message !== "object" || message === null)
        return "object expected";
      if (message.cmd != null && message.hasOwnProperty("cmd")) {
        if (!$util.isString(message.cmd))
          return "cmd: string expected";
      }
      return null;
    };
    ChargingCmd.fromObject = function fromObject(object) {
      if (object instanceof $root.imooc.ChargingCmd)
        return object;
      let message = new $root.imooc.ChargingCmd();
      if (object.cmd != null)
        message.cmd = String(object.cmd);
      return message;
    };
    ChargingCmd.toObject = function toObject(message, options) {
      if (!options)
        options = {};
      let object = {};
      if (options.defaults)
        object.cmd = "";
      if (message.cmd != null && message.hasOwnProperty("cmd"))
        object.cmd = message.cmd;
      return object;
    };
    ChargingCmd.prototype.toJSON = function toJSON() {
      return this.constructor.toObject(this, common_vendor.minimal.util.toJSONOptions);
    };
    ChargingCmd.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
      if (typeUrlPrefix === void 0) {
        typeUrlPrefix = "type.googleapis.com";
      }
      return typeUrlPrefix + "/imooc.ChargingCmd";
    };
    return ChargingCmd;
  }();
  return imooc2;
})();
exports.imooc = imooc;
//# sourceMappingURL=../../.sourcemap/mp-weixin/proto/proto.js.map
