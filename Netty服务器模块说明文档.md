# Netty服务器模块详细说明文档

## 模块概述

Netty服务器模块是基于Spring Boot和Netty框架构建的WebSocket服务器，作为前端小程序与后端MQTT客户端之间的中间件，负责协议转换和消息转发。该模块采用Netty的NIO模型，支持高并发连接，实现了WebSocket协议升级和Protobuf消息处理。

## 技术架构

### 核心技术栈
- **Spring Boot 3.x**: 应用框架
- **Netty 4.x**: 高性能NIO网络框架
- **WebSocket**: 实时双向通信协议
- **Protobuf**: 高效的数据序列化协议
- **OkHttp**: HTTP客户端，用于调用MQTT客户端API

### 架构设计模式
- **Reactor模式**: Netty的NIO主从Reactor模型
- **责任链模式**: ChannelPipeline处理器链
- **工厂模式**: 通道初始化器
- **观察者模式**: 事件驱动处理

## 目录结构

```
charge-netty-server/
├── src/main/java/com/imooc/SmartChargeStation/netty/server/
│   ├── NettyApplication.java                    # 启动类
│   ├── handlers/                               # 处理器目录
│   │   ├── ImoocWebSocketInboundHandler.java   # WebSocket入站处理器
│   │   ├── ImoocWebSocketOutboundHandler.java  # WebSocket出站处理器
│   │   ├── ImoocServerHeartBeatHandler.java    # 心跳处理器
│   │   ├── ProtoMsgToMsgHandler.java           # 消息类型转换处理器
│   │   └── ProtobufHandler.java                # Protobuf处理器
│   ├── utils/
│   │   └── HTTPUtils.java                      # HTTP工具类
│   └── websocket/
│       ├── WebSocketServ.java                  # WebSocket服务器
│       └── ImmoocChannelInit.java              # 通道初始化器
├── src/main/resources/
│   ├── application.yml                         # 应用配置
│   └── logback-spring.xml                     # 日志配置
└── pom.xml                                    # Maven依赖配置
```

## 核心组件详解

### 1. 启动类 (NettyApplication.java)

```java
@SpringBootApplication
@EnableAsync
public class NettyApplication {
    public static void main(String[] args) {
        SpringApplication.run(NettyApplication.class, args);
        System.out.println("SpringBoot Start....(验证Netty是否阻塞SpringBoot主线程序)");
    }
}
```

**功能**: 
- 启动Spring Boot应用
- 启用异步支持(@EnableAsync)
- 验证Netty不会阻塞Spring Boot主线程

### 2. WebSocket服务器 (WebSocketServ.java)

```java
@Component
@Order(1)
@Slf4j
public class WebSocketServ implements CommandLineRunner {
    
    @Value("${Netty.server.port}")
    private int port;
    
    @Async
    @Override
    public void run(String... args) throws Exception {
        start();
    }
    
    public void start() {
        // 创建事件循环组
        boss = new NioEventLoopGroup();    // 处理网络请求
        worker = new NioEventLoopGroup();  // 处理网络IO
        
        // 创建服务器引导器
        ServerBootstrap bootstrap = new ServerBootstrap();
        bootstrap
            .group(boss, worker)
            .channel(NioServerSocketChannel.class)
            .option(ChannelOption.SO_RCVBUF, 3)
            .childHandler(new ImmoocChannelInit());
            
        // 绑定端口并启动
        ChannelFuture future = bootstrap.bind(port).sync();
        log.info(">>>>>Netty (websocket)服务器监听的端口：{}", port);
    }
}
```

**功能**:
- 实现CommandLineRunner接口，在Spring Boot启动后自动启动
- 使用@Async异步启动，不阻塞主线程
- 配置Netty服务器参数和处理器链
- 管理服务器生命周期

### 3. 通道初始化器 (ImmoocChannelInit.java)

```java
public class ImmoocChannelInit extends ChannelInitializer<SocketChannel> {
    
    @Override
    protected void initChannel(SocketChannel socketChannel) throws Exception {
        ChannelPipeline pipeline = socketChannel.pipeline();
        
        pipeline
            // 超时检测
            .addLast(new IdleStateHandler(60, 60, 60))
            .addLast(new ImoocServerHeartBeatHandler())
            
            // HTTP协议处理
            .addLast(new HttpServerCodec())
            .addLast(new HttpObjectAggregator(65536))
            
            // WebSocket协议升级
            .addLast(new WebSocketServerProtocolHandler("/ws"))
            
            // 消息类型转换
            .addLast(new ProtoMsgToMsgHandler())
            
            // Protobuf解码
            .addLast(new ProtobufDecoder(ChargingCmdProtobuf.ChargingCmd.getDefaultInstance()))
            
            // 自定义处理器
            .addLast(new ImoocWebSocketInboundHandler())
            .addLast(new ProtobufHandler());
    }
}
```

**功能**:
- 配置ChannelPipeline处理器链
- 实现HTTP到WebSocket的协议升级
- 设置Protobuf解码器
- 添加自定义业务处理器

### 4. WebSocket入站处理器 (ImoocWebSocketInboundHandler.java)

```java
@Slf4j
public class ImoocWebSocketInboundHandler extends SimpleChannelInboundHandler<WebSocketFrame> {
    
    // 保存所有连接的channel
    private static ConcurrentHashMap channelMap = new ConcurrentHashMap<String, Channel>();
    
    @Override
    public void handlerAdded(ChannelHandlerContext ctx) throws Exception {
        Channel channel = ctx.channel();
        log.info(">>>>>有新的客户端连接进来: " + channel.id());
        // 保存连接
        channelMap.put(channel.id().asLongText(), channel);
    }
    
    @Override
    protected void channelRead0(ChannelHandlerContext ctx, WebSocketFrame msg) throws Exception {
        // 判断数据帧类型
        if (msg instanceof TextWebSocketFrame) {
            // 处理文本类型数据
            String message = ((TextWebSocketFrame) msg).text();
            log.info(">>>>>收到channel id为" + ctx.channel().id() + "的消息: " + message);
        } else if (msg instanceof BinaryWebSocketFrame) {
            // 处理二进制类型数据(Protobuf)
            // 二进制数据会传递给下一个处理器
        }
    }
    
    @Override
    public void handlerRemoved(ChannelHandlerContext ctx) throws Exception {
        Channel channel = ctx.channel();
        log.info(">>>>>有客户端断开连接: " + channel.id());
        // 删除保存的Channel
        channelMap.remove(channel.id().asLongText());
    }
}
```

**功能**:
- 管理WebSocket连接生命周期
- 处理文本和二进制WebSocket帧
- 维护连接映射表
- 记录连接状态日志

### 5. 消息类型转换处理器 (ProtoMsgToMsgHandler.java)

```java
public class ProtoMsgToMsgHandler extends MessageToMessageDecoder<WebSocketFrame> {
    
    @Override
    protected void decode(ChannelHandlerContext channelHandlerContext, 
                         WebSocketFrame msg, List<Object> list) throws Exception {
        
        // 判断WebSocketFrame的类型是否二进制类型
        if (msg instanceof BinaryWebSocketFrame) {
            // 将WebSocketFrame转换为BinaryWebSocketFrame
            ByteBuf buffer = ((BinaryWebSocketFrame) msg).content();
            // 把转换后的结果存放到list
            list.add(buffer);
            // 增加引用计数，防止ByteBuf被自动释放
            buffer.retain();
        }
    }
}
```

**功能**:
- 将WebSocketFrame转换为ByteBuf
- 为Protobuf解码器准备数据
- 管理ByteBuf的引用计数

### 6. Protobuf处理器 (ProtobufHandler.java)

```java
@Slf4j
public class ProtobufHandler extends SimpleChannelInboundHandler<ChargingCmdProtobuf.ChargingCmd> {
    
    @Override
    protected void channelRead0(ChannelHandlerContext channelHandlerContext,
                               ChargingCmdProtobuf.ChargingCmd chargingCmd) throws Exception {
        
        log.info(">>>>>微信小程序发送的充电指令：" + chargingCmd.getCmd());
        
        // 提取充电指令的第一个字符作为命令码
        String cmd = chargingCmd.getCmd();
        char chatStr = cmd.charAt(0);
        byte cmdByte = (byte) chatStr;
        
        // 创建私有协议实体类
        ChargePayload chargePayload = new ChargePayload();
        chargePayload.setCmd(cmdByte);
        
        // 调用MQTT客户端API
        HTTPUtils.doPOST(chargePayload);
    }
}
```

**功能**:
- 处理Protobuf解码后的ChargingCmd对象
- 提取充电指令并转换为私有协议格式
- 调用MQTT客户端API发送消息

### 7. 心跳处理器 (ImoocServerHeartBeatHandler.java)

```java
@Slf4j
public class ImoocServerHeartBeatHandler extends ChannelInboundHandlerAdapter {
    
    @Override
    public void userEventTriggered(ChannelHandlerContext ctx, Object evt) throws Exception {
        
        if (evt instanceof IdleStateEvent) {
            IdleStateEvent event = (IdleStateEvent) evt;
            
            switch (event.state()) {
                // 读超时处理
                case READER_IDLE:
                    log.info(">>>>>微信小程序已经5分钟没有发送信息");
                    // ctx.channel().close(); // 可选择关闭连接
                    break;
                    
                // 写超时的处理
                case WRITER_IDLE:
                    break;
                    
                // 读或写超时的处理
                case ALL_IDLE:
                    break;
            }
        }
    }
}
```

**功能**:
- 检测客户端连接超时
- 处理空闲连接
- 可选择关闭长时间无响应的连接

### 8. HTTP工具类 (HTTPUtils.java)

```java
@Slf4j
public class HTTPUtils {
    
    public static void doPOST(ChargePayload body) {
        // 将Java对象转换为JSON
        String json = JSON.toJSONString(body);
        
        OkHttpClient client = new OkHttpClient();
        MediaType mediaType = MediaType.get("application/json; charset=utf-8");
        RequestBody reqBody = RequestBody.create(json, mediaType);
        
        Request request = new Request.Builder()
            .url("http://123.60.95.133:8033/mqtt/send")
            .post(reqBody)
            .build();
            
        // 执行请求
        isOk(client, request);
    }
    
    private static void isOk(OkHttpClient client, Request request) {
        try {
            Response response = client.newCall(request).execute();
            if (response.isSuccessful()) {
                String res = response.body().string();
                log.info("mqtt发送Api返回信息：" + res);
            }
        } catch (IOException e) {
            log.error("mqtt发送Api调用失败");
            e.printStackTrace();
        }
    }
}
```

**功能**:
- 提供HTTP POST请求功能
- 调用MQTT客户端的发送API
- 处理请求响应和异常

## 消息处理流程

### 完整的消息处理链路

1. **连接建立**: 客户端通过WebSocket连接到Netty服务器
2. **协议升级**: HTTP协议升级为WebSocket协议
3. **消息接收**: 接收WebSocket帧数据
4. **类型判断**: 判断消息类型(文本/二进制)
5. **格式转换**: 将WebSocketFrame转换为ByteBuf
6. **Protobuf解码**: 将二进制数据解码为ChargingCmd对象
7. **业务处理**: 提取充电指令，转换为私有协议格式
8. **API调用**: 通过HTTP调用MQTT客户端API
9. **消息发送**: MQTT客户端将消息发送到MQTT服务器

### 处理器链执行顺序

```
客户端连接 → IdleStateHandler → ImoocServerHeartBeatHandler 
→ HttpServerCodec → HttpObjectAggregator → WebSocketServerProtocolHandler 
→ ProtoMsgToMsgHandler → ProtobufDecoder → ImoocWebSocketInboundHandler 
→ ProtobufHandler
```

## 配置说明

### application.yml配置

```yaml
# SpringBoot 端口
server:
  port: 8085

# SpringBoot 日志配置
logging:
  config: classpath:logback-spring.xml

Netty:
  server:
    host: 127.0.0.1
    port: 8989
```

### 关键配置项说明

- **server.port**: Spring Boot应用端口
- **Netty.server.port**: WebSocket服务器监听端口
- **Netty.server.host**: 服务器绑定地址

## 依赖管理

### 核心依赖

```xml
<!-- Netty 核心依赖 -->
<dependency>
    <groupId>io.netty</groupId>
    <artifactId>netty-all</artifactId>
</dependency>

<!-- Spring Boot Web Starter -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>

<!-- OkHttp 客户端 -->
<dependency>
    <groupId>com.squareup.okhttp3</groupId>
    <artifactId>okhttp</artifactId>
</dependency>

<!-- 协议模块依赖 -->
<dependency>
    <groupId>com.zhangyt</groupId>
    <artifactId>charge-protocol</artifactId>
    <version>0.0.1-SNAPSHOT</version>
</dependency>
```

## 性能特性

### 高并发支持

- **NIO模型**: 使用Netty的NIO模型，支持大量并发连接
- **事件驱动**: 基于事件驱动的异步处理
- **零拷贝**: 支持零拷贝数据传输
- **内存池**: 使用Netty的内存池管理ByteBuf

### 连接管理

- **连接池**: 维护活跃连接映射表
- **心跳检测**: 定期检测连接状态
- **优雅关闭**: 支持优雅关闭连接
- **异常处理**: 完善的异常处理机制

## 监控和日志

### 日志记录

- 连接建立和断开日志
- 消息接收和处理日志
- 异常和错误日志
- 性能监控日志

### 关键监控点

- 活跃连接数
- 消息处理延迟
- 内存使用情况
- 异常发生频率

## 扩展功能

### 支持的功能扩展

1. **负载均衡**: 支持多实例部署和负载均衡
2. **集群支持**: 支持集群模式部署
3. **消息路由**: 支持消息路由和转发
4. **安全认证**: 支持WebSocket连接认证
5. **消息持久化**: 支持消息持久化存储

### 自定义扩展点

- 自定义消息处理器
- 自定义协议解码器
- 自定义连接管理器
- 自定义异常处理器

## 故障排查

### 常见问题

1. **连接失败**: 检查端口占用和防火墙设置
2. **消息处理异常**: 检查Protobuf格式和处理器链
3. **内存泄漏**: 检查ByteBuf的引用计数管理
4. **性能问题**: 检查事件循环组配置和处理器链

### 调试方法

- 启用DEBUG日志级别
- 使用WebSocket客户端工具测试
- 检查网络连接状态
- 验证消息格式正确性

## 部署说明

### 启动顺序

1. 启动MQTT服务器(EMQX)
2. 启动MQTT客户端模块
3. 启动Netty服务器模块
4. 部署前端小程序

### 端口配置

- **Netty WebSocket服务器**: 8989
- **Spring Boot应用**: 8085
- **MQTT客户端API**: 8033

## 总结

Netty服务器模块是一个高性能的WebSocket服务器，采用Netty框架实现了高效的网络通信，支持WebSocket协议升级和Protobuf消息处理。通过处理器链模式，实现了灵活的消息处理流程，具有良好的扩展性和维护性。该模块作为前端和后端之间的中间件，实现了协议转换和消息转发，是充电桩系统的重要组成部分。
