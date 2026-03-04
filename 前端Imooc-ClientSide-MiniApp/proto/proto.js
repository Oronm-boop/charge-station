/*eslint-disable block-scoped-var, id-length, no-control-regex, no-magic-numbers, no-prototype-builtins, no-redeclare, no-shadow, no-var, sort-vars*/
import * as $protobuf from "protobufjs/minimal";

// Common aliases
const $Reader = $protobuf.Reader, $Writer = $protobuf.Writer, $util = $protobuf.util;

// Exported root namespace
const $root = $protobuf.roots["default"] || ($protobuf.roots["default"] = {});

export const imooc = $root.imooc = (() => {

    /**
     * Namespace imooc.
     * @exports imooc
     * @namespace
     */
    const imooc = {};

    imooc.ChargingCmd = (function() {

        /**
         * Properties of a ChargingCmd.
         * @memberof imooc
         * @interface IChargingCmd
         * @property {string|null} [cmd] ChargingCmd cmd
         */

        /**
         * Constructs a new ChargingCmd.
         * @memberof imooc
         * @classdesc Represents a ChargingCmd.
         * @implements IChargingCmd
         * @constructor
         * @param {imooc.IChargingCmd=} [properties] Properties to set
         */
        function ChargingCmd(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * ChargingCmd cmd.
         * @member {string} cmd
         * @memberof imooc.ChargingCmd
         * @instance
         */
        ChargingCmd.prototype.cmd = "";

        /**
         * Creates a new ChargingCmd instance using the specified properties.
         * @function create
         * @memberof imooc.ChargingCmd
         * @static
         * @param {imooc.IChargingCmd=} [properties] Properties to set
         * @returns {imooc.ChargingCmd} ChargingCmd instance
         */
        ChargingCmd.create = function create(properties) {
            return new ChargingCmd(properties);
        };

        /**
         * Encodes the specified ChargingCmd message. Does not implicitly {@link imooc.ChargingCmd.verify|verify} messages.
         * @function encode
         * @memberof imooc.ChargingCmd
         * @static
         * @param {imooc.IChargingCmd} message ChargingCmd message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        ChargingCmd.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.cmd != null && Object.hasOwnProperty.call(message, "cmd"))
                writer.uint32(/* id 1, wireType 2 =*/10).string(message.cmd);
            return writer;
        };

        /**
         * Encodes the specified ChargingCmd message, length delimited. Does not implicitly {@link imooc.ChargingCmd.verify|verify} messages.
         * @function encodeDelimited
         * @memberof imooc.ChargingCmd
         * @static
         * @param {imooc.IChargingCmd} message ChargingCmd message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        ChargingCmd.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a ChargingCmd message from the specified reader or buffer.
         * @function decode
         * @memberof imooc.ChargingCmd
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {imooc.ChargingCmd} ChargingCmd
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        ChargingCmd.decode = function decode(reader, length) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.imooc.ChargingCmd();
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

        /**
         * Decodes a ChargingCmd message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof imooc.ChargingCmd
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {imooc.ChargingCmd} ChargingCmd
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        ChargingCmd.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a ChargingCmd message.
         * @function verify
         * @memberof imooc.ChargingCmd
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        ChargingCmd.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.cmd != null && message.hasOwnProperty("cmd"))
                if (!$util.isString(message.cmd))
                    return "cmd: string expected";
            return null;
        };

        /**
         * Creates a ChargingCmd message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof imooc.ChargingCmd
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {imooc.ChargingCmd} ChargingCmd
         */
        ChargingCmd.fromObject = function fromObject(object) {
            if (object instanceof $root.imooc.ChargingCmd)
                return object;
            let message = new $root.imooc.ChargingCmd();
            if (object.cmd != null)
                message.cmd = String(object.cmd);
            return message;
        };

        /**
         * Creates a plain object from a ChargingCmd message. Also converts values to other types if specified.
         * @function toObject
         * @memberof imooc.ChargingCmd
         * @static
         * @param {imooc.ChargingCmd} message ChargingCmd
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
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

        /**
         * Converts this ChargingCmd to JSON.
         * @function toJSON
         * @memberof imooc.ChargingCmd
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        ChargingCmd.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for ChargingCmd
         * @function getTypeUrl
         * @memberof imooc.ChargingCmd
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        ChargingCmd.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/imooc.ChargingCmd";
        };

        return ChargingCmd;
    })();

    return imooc;
})();

export { $root as default };
