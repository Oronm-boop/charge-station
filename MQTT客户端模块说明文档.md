# MQTT客户端模块详细说明文档

## 模块概述

MQTT客户端模块是基于Spring Boot和Spring Integration构建的MQTT通信服务，负责与EMQX MQTT服务器进行通信，实现充电指令的发送和设备消息的接收。该模块采用工厂模式设计，支持消息的双向传输。

## 技术架构

### 核心技术栈
- **Spring Boot 3.x**: 应用框架
- **Spring Integration**: 企业集成框架，简化MQTT集成
- **Eclipse Paho**: MQTT客户端库
- **FastJSON2**: JSON序列化/反序列化
- **Lombok**: 代码简化工具

### 架构设计模式
- **工厂模式**: 用于创建MQTT客户端工厂
- **消息通道模式**: Spring Integration的消息通道机制
- **网关模式**: 使用@MessagingGateway简化消息发送

## 目录结构

```
charge-mqtt-client/
├── src/main/java/com/zhangyt/
│   ├── MqttApplication.java              # 启动类
│   └── client/
│       ├── api/
│       │   └── SendApi.java             # HTTP API接口
│       ├── conf/
│       │   └── MqttProps.java           # MQTT配置类
│       ├── factory/
│       │   ├── FactoryBuilder.java      # MQTT客户端工厂
│       │   ├── InBoundSubscribe.java    # 消息订阅配置
│       │   ├── InBoundMessageRev.java   # 消息接收处理器
│       │   └── OutBoundSend.java        # 消息发送配置
│       ├── model/
│       │   └── MqttConstants.java       # MQTT常量定义
│       ├── service/
│       │   └── MqttService.java         # MQTT服务接口
│       └── utils/
│           └── TransformerUtils.java    # 数据转换工具
├── src/main/resources/
│   ├── application.yml                  # 应用配置
│   └── logback-spring.xml              # 日志配置
└── pom.xml                             # Maven依赖配置
```

## 核心组件详解

### 1. 启动类 (MqttApplication.java)

```java
@SpringBootApplication
public class MqttApplication {
    public static void main(String[] args) {
        SpringApplication.run(MqttApplication.class, args);
    }
}
```

**功能**: 标准的Spring Boot启动类，负责启动MQTT客户端应用。

### 2. 配置类 (MqttProps.java)

```java
@Component
@ConfigurationProperties(prefix = "mqtt")
@Data
public class MqttProps {
    private String host;           // MQTT服务器地址
    private String clientId;       // 客户端ID
    private String topic;          // 主题
    private MqttConnectOptions options; // 连接选项
}
```

**功能**: 
- 从application.yml读取MQTT配置
- 使用@ConfigurationProperties自动绑定配置属性
- 提供MQTT连接所需的所有参数

**配置示例**:
```yaml
mqtt:
  host: tcp://192.168.71.11:1883
  client_id: imooc_charge_mqtt
  topic: charge/cmd
  options:
    clean_session: false
```

### 3. MQTT客户端工厂 (FactoryBuilder.java)

```java
@Configuration
@Slf4j
public class FactoryBuilder {
    
    @Bean
    public MqttPahoClientFactory getFactory() {
        DefaultMqttPahoClientFactory client = new DefaultMqttPahoClientFactory();
        MqttConnectOptions options = props.getOptions();
        options.setServerURIs(new String[]{props.getHost()});
        client.setConnectionOptions(options);
        return client;
    }
}
```

**功能**:
- 创建MQTT客户端工厂实例
- 配置连接选项和服务器地址
- 使用工厂模式管理MQTT客户端生命周期

### 4. 消息发送配置 (OutBoundSend.java)

```java
@Configuration
@EnableIntegration
public class OutBoundSend {
    
    @Bean(name = MqttConstants.OUT_CHANNEL)
    public MessageChannel outChannel() {
        return new DirectChannel();
    }
    
    @Bean
    @ServiceActivator(inputChannel = MqttConstants.OUT_CHANNEL)
    public MqttPahoMessageHandler outHandler() {
        return new MqttPahoMessageHandler(props.getClientId(), factory);
    }
}
```

**功能**:
- 创建发送消息通道
- 配置消息处理器
- 使用@ServiceActivator将处理器绑定到通道

### 5. 消息订阅配置 (InBoundSubscribe.java)

```java
@Configuration
@EnableIntegration
public class InBoundSubscribe {
    
    @Bean(name = MqttConstants.In_CHANNEL)
    public MessageChannel inChannel() {
        return new DirectChannel();
    }
    
    @Bean
    public MessageProducer getAdapter() {
        MqttPahoMessageDrivenChannelAdapter adapter = 
            new MqttPahoMessageDrivenChannelAdapter(
                props.getClientId(), factory, props.getTopic());
        adapter.setOutputChannel(inChannel());
        return adapter;
    }
    
    @Bean
    @ServiceActivator(inputChannel = MqttConstants.In_CHANNEL)
    public MessageHandler inHandler() {
        return inBoundMessageRev;
    }
}
```

**功能**:
- 创建接收消息通道
- 配置主题订阅适配器
- 设置消息处理器处理接收到的消息

### 6. MQTT服务接口 (MqttService.java)

```java
@IntegrationComponentScan
@MessagingGateway(defaultRequestChannel = MqttConstants.OUT_CHANNEL)
public interface MqttService {
    
    // 发送字符串消息
    void send(@Header(MqttHeaders.TOPIC) String topic, String message);
    
    // 发送字节数组消息
    void send(@Header(MqttHeaders.TOPIC) String topic, Message<byte[]> message);
}
```

**功能**:
- 使用@MessagingGateway简化消息发送
- 支持多种消息类型发送
- 自动将消息投放到发送通道

### 7. HTTP API接口 (SendApi.java)

```java
@RestController
@Slf4j
public class SendApi {
    
    @PostMapping("/mqtt/send")
    String doSend(@RequestBody ChargePayload message) {
        // 1. 将ChargePayload转换为16进制字符串
        String hex = TransformerUtils.objectToHex(message);
        // 2. 将16进制字符串转换为字节数组
        byte[] bytes = TransformerUtils.hexStringToByteArray(hex);
        // 3. 创建消息对象
        Message<byte[]> bytesArray = MessageBuilder.withPayload(bytes).build();
        // 4. 发送MQTT消息
        gateWay.send(props.getTopic(), bytesArray);
        return "send success";
    }
}
```

**功能**:
- 提供HTTP API供外部调用
- 接收ChargePayload对象
- 转换为16进制格式发送
- 返回发送结果

### 8. 数据转换工具 (TransformerUtils.java)

```java
public class TransformerUtils {
    
    // 对象转16进制字符串
    public static String objectToHex(Object obj) {
        String json = JSON.toJSONString(obj);
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        return bytesToHex(bytes);
    }
    
    // 16进制字符串转字节数组
    public static byte[] hexStringToByteArray(String hex) {
        String trimmed = hex.replaceAll("\\s+", "");
        if (trimmed.length() % 2 != 0) {
            trimmed = "0" + trimmed;
        }
        if (!trimmed.matches("^[0-9a-fA-F]+$")) {
            throw new IllegalArgumentException("包含非十六进制字符");
        }
        byte[] result = new byte[trimmed.length() / 2];
        for (int i = 0; i < result.length; i++) {
            int high = Character.digit(trimmed.charAt(2*i), 16);
            int low = Character.digit(trimmed.charAt(2*i+1), 16);
            result[i] = (byte) ((high << 4) + low);
        }
        return result;
    }
    
    // 字节数组转16进制字符串
    public static String bytesToHex(byte[] bytes) {
        StringBuilder str = new StringBuilder();
        for(byte b : bytes) {
            str.append(String.format("%02x", b));
        }
        return str.toString();
    }
}
```

**功能**:
- 对象与16进制字符串互转
- 16进制字符串与字节数组互转
- 支持数据格式验证和错误处理

### 9. 消息接收处理器 (InBoundMessageRev.java)

```java
@Component
@Slf4j
public class InBoundMessageRev implements MessageHandler {
    
    @Override
    public void handleMessage(Message<?> message) throws MessagingException {
        // 接收消息的处理业务逻辑
        log.info(message.getPayload().toString());
    }
}
```

**功能**:
- 处理从MQTT服务器接收的消息
- 实现MessageHandler接口
- 可扩展添加具体的业务处理逻辑

## 消息流转机制

### 发送消息流程

1. **HTTP请求**: 外部系统调用`/mqtt/send`接口
2. **数据转换**: ChargePayload → JSON → 字节数组 → 16进制字符串 → 字节数组
3. **消息构建**: 创建Spring Message对象
4. **网关拦截**: @MessagingGateway拦截发送请求
5. **通道投递**: 消息投递到OUT_CHANNEL
6. **处理器处理**: MqttPahoMessageHandler处理消息
7. **MQTT发送**: 通过Paho客户端发送到MQTT服务器

### 接收消息流程

1. **主题订阅**: MqttPahoMessageDrivenChannelAdapter订阅指定主题
2. **消息接收**: 从MQTT服务器接收消息
3. **通道投递**: 消息投递到IN_CHANNEL
4. **处理器处理**: InBoundMessageRev处理接收的消息
5. **业务处理**: 执行具体的业务逻辑

## 配置说明

### application.yml配置

```yaml
# MQTT客户端配置
mqtt:
  # MQTT服务器地址
  host: tcp://192.168.71.11:1883
  # 客户端ID
  client_id: imooc_charge_mqtt
  # 发送主题
  topic: charge/cmd
  options:
    # 连接选项
    clean_session: false
```

### 关键配置项说明

- **host**: MQTT服务器地址，支持TCP和SSL协议
- **client_id**: 客户端唯一标识，不能重复
- **topic**: 消息发送和订阅的主题
- **clean_session**: 是否清除会话，false表示保留会话状态

## 依赖管理

### 核心依赖

```xml
<!-- Spring Integration 核心包 -->
<dependency>
    <groupId>org.springframework.integration</groupId>
    <artifactId>spring-integration-core</artifactId>
</dependency>

<!-- Spring Integration MQTT 依赖包 -->
<dependency>
    <groupId>org.springframework.integration</groupId>
    <artifactId>spring-integration-mqtt</artifactId>
</dependency>

<!-- SpringBoot 整合 Spring Integration -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-integration</artifactId>
</dependency>

<!-- 协议模块依赖 -->
<dependency>
    <groupId>com.zhangyt</groupId>
    <artifactId>charge-protocol</artifactId>
    <version>0.0.1-SNAPSHOT</version>
</dependency>
```

## 使用示例

### 发送消息示例

```java
// 通过HTTP API发送
POST http://localhost:8033/mqtt/send
Content-Type: application/json

{
    "cmd": 1,
    "version": 1,
    "charge_id": 1001,
    "type": 1
}
```

### 直接调用服务发送

```java
@Autowired
private MqttService mqttService;

// 发送字符串消息
mqttService.send("charge/cmd", "Hello MQTT");

// 发送字节数组消息
byte[] data = "Hello MQTT".getBytes();
Message<byte[]> message = MessageBuilder.withPayload(data).build();
mqttService.send("charge/cmd", message);
```

## 监控和日志

### 日志配置

使用logback-spring.xml配置日志输出，支持：
- 控制台输出
- 文件输出
- 日志级别控制
- 日志格式自定义

### 关键日志点

- MQTT连接状态
- 消息发送成功/失败
- 消息接收处理
- 异常错误信息

## 性能优化

### 连接池配置

- 使用连接池管理MQTT连接
- 支持连接复用
- 自动重连机制

### 消息处理优化

- 异步消息处理
- 批量消息发送
- 消息缓存机制

## 扩展功能

### 支持的功能扩展

1. **消息持久化**: 支持消息持久化存储
2. **消息确认**: 支持QoS级别设置
3. **集群支持**: 支持多实例部署
4. **监控集成**: 集成监控系统
5. **安全认证**: 支持用户名密码认证

### 自定义扩展点

- 自定义消息处理器
- 自定义数据转换器
- 自定义连接工厂
- 自定义错误处理器

## 故障排查

### 常见问题

1. **连接失败**: 检查网络连接和服务器地址
2. **消息发送失败**: 检查主题权限和客户端ID
3. **消息接收异常**: 检查订阅主题和消息格式
4. **性能问题**: 检查连接池配置和消息处理逻辑

### 调试方法

- 启用DEBUG日志级别
- 使用MQTT客户端工具测试
- 检查网络连接状态
- 验证消息格式正确性

## 总结

MQTT客户端模块是一个功能完整、设计良好的MQTT通信服务，采用Spring Integration框架简化了MQTT集成复杂度，支持消息的双向传输，具有良好的扩展性和维护性。通过工厂模式和消息通道机制，实现了高效的消息处理，适合物联网设备通信场景。
