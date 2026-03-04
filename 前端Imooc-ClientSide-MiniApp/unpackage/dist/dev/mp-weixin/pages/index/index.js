"use strict";
const common_vendor = require("../../common/vendor.js");
const proto_proto = require("../../proto/proto.js");
const common_assets = require("../../common/assets.js");
const _sfc_main = {
  data() {
    return {
      title: "充电桩微信小程序 Demo",
      //socket对象
      sockeTask: null,
      //websocket通道是否已打开
      is_socket_open: false
    };
  },
  mounted() {
  },
  onLoad() {
    this.webSocketInit();
  },
  methods: {
    //WebSocket初始化
    webSocketInit() {
      this.socketTask = common_vendor.index.connectSocket({
        //demo连接地址
        // url: 'ws://127.0.0.1:8085/ws/server',
        //NettyServer连接地址
        url: "ws://127.0.0.1:8989/ws",
        header: {
          "content-type": "application/json"
          // "Content-Type": "application/octet-stream"
        },
        success: () => {
          common_vendor.index.__f__("log", "at pages/index/index.vue:56", "imooc WebSocket创建成功");
        },
        fail: () => {
          common_vendor.index.__f__("log", "at pages/index/index.vue:60", "imooc WebSocket创建失败");
        }
      });
      this.socketTask.onOpen((res) => {
        this.is_socket_open = true;
        common_vendor.index.__f__("log", "at pages/index/index.vue:73", "imooc WebSocket连接已打开！");
      });
      this.socketTask.onClose((res) => {
        this.is_socket_open = false;
        common_vendor.index.__f__("log", "at pages/index/index.vue:88", "imooc WebSocket已关闭");
      });
      this.socketTask.onMessage((res) => {
        common_vendor.index.__f__("log", "at pages/index/index.vue:95", "收到Netty服务端内容：" + res.data);
      });
      common_vendor.index.onSocketError((res) => {
        common_vendor.index.__f__("info", "at pages/index/index.vue:105", "imooc 监听WebSocket错误: " + res.errMsg);
      });
    },
    //WebSocket发送protobuf消息
    messageSend() {
      common_vendor.index.__f__("log", "at pages/index/index.vue:117", this.is_socket_open);
      common_vendor.index.__f__("log", "at pages/index/index.vue:118", this.socketTask);
      if (this.is_socket_open) {
        let cmdData = proto_proto.imooc.ChargingCmd.create({
          cmd: "1: Imooc Start Charge"
          // cmd: '3',
        });
        let cmdU8 = proto_proto.imooc.ChargingCmd.encode(cmdData).finish();
        let cmdBuffer = Uint8Array.from(cmdU8).buffer;
        this.socketTask.send({
          data: cmdBuffer,
          // data: '测试websocket数据',
          async success() {
            common_vendor.index.__f__("log", "at pages/index/index.vue:143", "Protobuf序列数据已发送");
          }
        });
      } else {
        common_vendor.index.__f__("log", "at pages/index/index.vue:147", "消息发送失败!");
      }
    },
    //WebSocket接收消息
    getMessage() {
      common_vendor.index.__f__("log", "at pages/index/index.vue:156", this.is_socket_open);
      common_vendor.index.__f__("log", "at pages/index/index.vue:157", this.socketTask);
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_assets._imports_0,
    b: common_vendor.t($data.title),
    c: common_vendor.o((...args) => $options.messageSend && $options.messageSend(...args))
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/index/index.js.map
