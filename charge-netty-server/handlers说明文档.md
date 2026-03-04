# Netty Handlers 说明文档

## 概述

本文档描述了 `charge-netty-server` 项目中 `handlers` 包下各个处理器类的作用和功能。这些处理器构成了 Netty 服务器的核心业务逻辑处理链，负责 WebSocket 通信、Protobuf 消息处理、心跳检测等功能。

## 处理器列表

### 1. ImoocServerHeartBeatHandler

**类型**: 入站处理器 (ChannelInboundHandlerAdapter)

**主要功能**: 
- 处理客户端连接的超时事件（心跳检测）
- 监听 `IdleStateEvent` 事件，当客户端在指定时间内没有发送数据时触发

**工作原理**:
- 接收 `IdleStateHandler` 传递过来的空闲状态事件
- 支持三种超时类型的处理：
  - `READER_IDLE`: 读超时（5分钟内没有接收到微信小程序的消息）
  - `WRITER_IDLE`: 写超时
  - `ALL_IDLE`: 读写超时

**使用场景**: 
- 检测客户端是否存活
- 及时清理无效连接
- 保证长连接的稳定性

---

### 2. ImoocWebSocketInboundHandler

**类型**: 入站处理器 (SimpleChannelInboundHandler\<WebSocketFrame\>)

**主要功能**: 
- 处理 WebSocket 连接的生命周期管理
- 接收和处理客户端发送的 WebSocket 数据帧
- 维护所有活跃连接的 Channel 映射表

**核心方法**:
- `handlerAdded()`: 当有新客户端连接时触发，保存 channel 到 ConcurrentHashMap
- `channelRead0()`: 接收 WebSocket 数据帧，支持文本帧和二进制帧两种类型
  - `TextWebSocketFrame`: 处理文本类型的消息
  - `BinaryWebSocketFrame`: 处理二进制类型的消息（Protobuf 序列化数据）
- `handlerRemoved()`: 当连接断开时触发，从映射表中移除对应的 channel

**数据结构**:
```java
ConcurrentHashMap<String, Channel> channelMap;
```
用于保存所有连接的 channel，key 为 channel id，value 为 Channel 对象

**使用场景**: 
- WebSocket 连接管理
- 消息接收和分发
- 支持向指定用户发送消息

---

### 3. ImoocWebSocketOutboundHandler

**类型**: 出站处理器 (ChannelOutboundHandlerAdapter)

**主要功能**: 
- 主动推送消息到微信小程序客户端
- 通过定时任务实现消息的定期推送

**工作原理**:
- `handlerAdded()`: 当处理器添加到管道时，创建定时任务
  - 使用 `Timer` 每隔 5 秒推送一次消息
  - 消息内容包含当前时间戳
- `handlerRemoved()`: 当处理器从管道移除时，取消定时任务

**推送频率**: 每 5 秒推送一次

**消息格式**: 
```
"message from netty " + 时间戳
```

**使用场景**: 
- 服务器主动推送实时数据
- 充电状态更新通知
- 系统消息推送

---

### 4. ProtobufHandler

**类型**: 入站处理器 (SimpleChannelInboundHandler\<ChargingCmdProtobuf.ChargingCmd\>)

**主要功能**: 
- 处理 Protobuf 反序列化后的充电指令
- 将充电指令转换为私有协议格式
- 通过 HTTP 调用 MQTT 客户端模块发送消息到硬件设备

**处理流程**:
1. 接收反序列化后的 `ChargingCmd` 对象
2. 提取充电指令的第一个字符
3. 将字符转换为 byte 类型
4. 封装成 `ChargePayload` 对象
5. 通过 `HTTPUtils.doPOST()` 调用 MQTT 客户端 API

**协议转换原因**:
- 16进制相比 JSON 更加紧凑，传输效率更高
- 编解码速度更快
- 占用内存更少，适合嵌入式硬件设备
- 对设备计算能力要求更低

**使用场景**: 
- 处理微信小程序下发的充电指令
- 协议转换和适配
- 与 MQTT 模块对接

---

### 5. ProtoMsgToMsgHandler

**类型**: 消息转换解码器 (MessageToMessageDecoder\<WebSocketFrame\>)

**主要功能**: 
- 将 WebSocket 数据帧转换为特定类型的数据
- 为后续的 Protobuf 解码器准备数据

**工作原理**:
1. 判断 `WebSocketFrame` 是否为 `BinaryWebSocketFrame` 类型
2. 如果是二进制帧，提取其中的 `ByteBuf` 内容
3. 将提取的 `ByteBuf` 添加到输出列表中
4. 调用 `retain()` 增加引用计数，防止 ByteBuf 被过早释放

**关键技术点**:
- `retain()`: 增加 ByteBuf 的引用计数，确保数据在后续处理器中仍然可用
- 只处理二进制类型的 WebSocket 帧

**使用场景**: 
- 作为 Protobuf 解码器的前置处理器
- 消息类型转换和适配
- 配合 `ProtobufDecoder` 一起使用

---

## Handler 处理链顺序

在 Netty 管道中，这些 Handler 的典型配置顺序如下：

```
客户端 WebSocket 消息
    ↓
ImoocWebSocketInboundHandler (接收 WebSocket 帧)
    ↓
ProtoMsgToMsgHandler (转换为 ByteBuf)
    ↓
ProtobufDecoder (Protobuf 解码)
    ↓
ProtobufHandler (业务逻辑处理)
    ↓
ImoocServerHeartBeatHandler (心跳检测)
    ↓
ImoocWebSocketOutboundHandler (主动推送消息)
```

## 技术栈

- **Netty**: 异步事件驱动的网络应用框架
- **WebSocket**: 提供全双工通信
- **Protobuf**: Google 的高效序列化协议
- **MQTT**: 轻量级物联网通信协议

## 系统架构

```
微信小程序 <--WebSocket--> Netty 服务器 <--HTTP--> MQTT 客户端 <--MQTT--> 充电桩硬件
```

1. 微信小程序通过 WebSocket 连接到 Netty 服务器
2. 消息使用 Protobuf 序列化传输
3. Netty 服务器接收指令后，通过 HTTP 调用 MQTT 客户端
4. MQTT 客户端将指令以 16 进制私有协议发送到充电桩硬件

## 总结

这些 Handler 共同构成了一个完整的实时通信系统，支持：
- 微信小程序与服务器的实时双向通信
- 高效的 Protobuf 消息序列化
- 可靠的心跳检测机制
- 灵活的消息推送能力
- 与 MQTT 物联网协议的无缝对接

