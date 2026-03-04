# IoTDB模块详细说明文档

## 模块概述

IoTDB模块是基于Apache IoTDB时序数据库构建的数据存储和查询服务，专门用于存储和管理充电桩设备产生的时序数据。该模块采用Spring Boot框架，通过连接池管理IoTDB会话，提供高效的数据存储、查询和分析功能，支持充电桩运行状态、充电记录、设备监控等时序数据的持久化存储。

## 技术架构

### 核心技术栈
- **Spring Boot 3.x**: 应用框架
- **Apache IoTDB**: 时序数据库
- **IoTDB Session Pool**: 连接池管理
- **Maven**: 依赖管理和构建工具

### 架构设计模式
- **连接池模式**: 使用SessionPool管理数据库连接
- **服务层模式**: 分离业务逻辑和数据访问
- **配置模式**: 外部化配置管理
- **工具类模式**: 提供便捷的数据操作工具

## 目录结构

```
charge-iotdb/
├── src/main/java/com/zhangyt/
│   ├── IoTDBApplication.java              # 启动类
│   ├── config/
│   │   └── IotDBSessionConf.java         # IoTDB会话配置类
│   ├── service/
│   │   ├── IoTDBService.java             # IoTDB服务接口
│   │   └── impl/
│   │       └── IoTDBServiceImpl.java     # IoTDB服务实现类
│   └── utils/
│       └── IoTDBUtils.java               # IoTDB工具类
├── src/main/resources/
│   └── application.yml                   # 应用配置
├── src/test/java/
│   └── IotDBSessionConfTest.java         # 配置测试类
└── pom.xml                              # Maven依赖配置
```

## 核心组件详解

### 1. 启动类 (IoTDBApplication.java)

```java
@SpringBootApplication
public class IoTDBApplication {
    public static void main(String[] args) {
        SpringApplication.run(IoTDBApplication.class, args);
    }
}
```

**功能**: 标准的Spring Boot启动类，负责启动IoTDB数据服务应用。

### 2. IoTDB会话配置类 (IotDBSessionConf.java)

```java
@Configuration
@Slf4j
public class IotDBSessionConf {
    
    @Value("${iotdb.username}")
    private String username;
    
    @Value("${iotdb.password}")
    private String password;
    
    @Value("${iotdb.ip}")
    private String ip;
    
    @Value("${iotdb.port}")
    private int port;
    
    @Value("${iotdb.maxSize}")
    private int maxSize;
    
    // Session线程池
    private static SessionPool pool;
    
    @Bean
    public SessionPool initSessionPool() {
        if (pool == null) {
            log.info(">>>>>SessionPool初始化....");
            
            pool = new SessionPool.Builder()
                .user(username)
                .password(password)
                .host(ip)
                .port(port)
                .maxSize(maxSize)
                .build();
        }
        return pool;
    }
}
```

**功能**:
- 配置IoTDB连接参数
- 创建和管理SessionPool连接池
- 使用单例模式确保连接池唯一性
- 支持连接池大小配置

### 3. IoTDB服务接口 (IoTDBService.java)

```java
public interface IoTDBService {
    
    /**
     * 根据自定义sql语句查询数据
     * @param sql SQL查询语句
     * @return SessionDataSetWrapper 查询结果集
     */
    SessionDataSetWrapper executeQueryStatement(String sql);
    
    /**
     * 根据时间区间(左闭右开)查询数据
     * @param path 时间序列的命名
     * @param startTime 开始时间戳
     * @param endTime 结束时间戳 (不包含)
     * @param timeOut 过期时间
     * @return SessionDataSetWrapper 查询结果集
     */
    SessionDataSetWrapper executeRawDataQuery(List<String> path, long startTime, long endTime, long timeOut);
    
    /**
     * 打印查询结果
     * @param sessionDataSetWrapper 查询结果集
     */
    void printQueryResults(SessionDataSetWrapper sessionDataSetWrapper);
}
```

**功能**:
- 定义IoTDB数据操作接口
- 支持SQL查询和原始数据查询
- 提供结果集处理方法

### 4. IoTDB服务实现类 (IoTDBServiceImpl.java)

```java
@Service
public class IoTDBServiceImpl implements IoTDBService {
    
    @Resource
    private IotDBSessionConf conf;
    
    @Override
    public SessionDataSetWrapper executeQueryStatement(String sql) {
        SessionPool pool = conf.initSessionPool();
        SessionDataSetWrapper sessionDataSetWrapper = null;
        try {
            sessionDataSetWrapper = pool.executeQueryStatement(sql);
        } catch (IoTDBConnectionException e) {
            throw new RuntimeException(e);
        } catch (StatementExecutionException e) {
            throw new RuntimeException(e);
        }
        return sessionDataSetWrapper;
    }
    
    @Override
    public SessionDataSetWrapper executeRawDataQuery(List<String> path, long startTime, long endTime, long timeOut) {
        SessionPool pool = conf.initSessionPool();
        SessionDataSetWrapper sessionDataSetWrapper = null;
        try {
            sessionDataSetWrapper = pool.executeRawDataQuery(path, startTime, endTime, timeOut);
        } catch (IoTDBConnectionException e) {
            throw new RuntimeException(e);
        } catch (StatementExecutionException e) {
            throw new RuntimeException(e);
        }
        return sessionDataSetWrapper;
    }
    
    @Override
    public void printQueryResults(SessionDataSetWrapper sessionDataSetWrapper) {
        try {
            // 获取列名（即时间序列路径和时间戳）
            List<String> columnNames = sessionDataSetWrapper.getColumnNames();
            System.out.println("Columns: " + String.join(", ", columnNames));
            
            // 遍历结果集
            while (sessionDataSetWrapper.hasNext()) {
                RowRecord rowRecord = sessionDataSetWrapper.next();
                // 获取时间戳
                long timestamp = rowRecord.getTimestamp();
                System.out.print("Timestamp: " + timestamp + " | ");
                
                // 获取字段值
                List<Field> fields = rowRecord.getFields();
                for (int i = 0; i < fields.size(); i++) {
                    Field field = fields.get(i);
                    String columnName = columnNames.get(i + 1); // 第一列是时间戳，所以从第二列开始
                    if (field.getDataType() == null) {
                        System.out.print(columnName + ": NULL ");
                    } else {
                        System.out.print(columnName + ": " + field.getStringValue() + " ");
                    }
                }
                System.out.println();
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            // 关闭结果集
            sessionDataSetWrapper.close();
        }
    }
}
```

**功能**:
- 实现IoTDB数据操作接口
- 提供SQL查询和原始数据查询功能
- 实现查询结果的格式化输出
- 处理数据库连接异常
- 自动管理结果集资源

### 5. IoTDB工具类 (IoTDBUtils.java)

```java
@Component
public class IoTDBUtils {
    
    @Resource
    private IoTDBService service;
    
    /**
     * 根据自定义sql语句查询数据
     * @param sql SQL查询语句
     * @return SessionDataSetWrapper 查询结果集
     */
    SessionDataSetWrapper executeQueryStatement(String sql) {
        return service.executeQueryStatement(sql);
    }
    
    /**
     * 根据时间区间(左闭右开)查询数据
     * @param path 时间序列的命名
     * @param startTime 开始时间戳
     * @param endTime 结束时间戳 (不包含)
     * @param timeOut 过期时间
     * @return SessionDataSetWrapper 查询结果集
     */
    SessionDataSetWrapper executeRawDataQuery(List<String> path, long startTime, long endTime, long timeOut) {
        return service.executeRawDataQuery(path, startTime, endTime, timeOut);
    }
}
```

**功能**:
- 提供便捷的IoTDB操作工具方法
- 封装服务层调用
- 简化数据查询操作

## 配置说明

### application.yml配置

```yaml
iotdb:
  username: root          # IoTDB用户名
  password: root          # IoTDB密码
  ip: 192.168.71.11      # IoTDB服务器IP地址
  port: 6667             # IoTDB服务器端口
  maxSize: 200           # 连接池最大连接数
```

### 关键配置项说明

- **username**: IoTDB数据库用户名
- **password**: IoTDB数据库密码
- **ip**: IoTDB服务器IP地址
- **port**: IoTDB服务器端口，默认6667
- **maxSize**: SessionPool连接池最大连接数

## 依赖管理

### 核心依赖

```xml
<!-- Spring Boot Web Starter -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>

<!-- IoTDB Session -->
<dependency>
    <groupId>org.apache.iotdb</groupId>
    <artifactId>iotdb-session</artifactId>
</dependency>
```

## 数据模型设计

### 时序数据存储结构

IoTDB采用层次化的时间序列命名结构，适合充电桩数据的存储：

```
root.charging_station.{station_id}.{device_type}.{measurement}
```

#### 示例数据模型

```
root.charging_station.station001.status.voltage
root.charging_station.station001.status.current
root.charging_station.station001.status.power
root.charging_station.station001.status.temperature
root.charging_station.station001.charging.start_time
root.charging_station.station001.charging.end_time
root.charging_station.station001.charging.energy_consumed
```

### 数据类型支持

IoTDB支持多种数据类型：
- **BOOLEAN**: 布尔类型，用于开关状态
- **INT32**: 32位整数，用于设备ID、状态码
- **INT64**: 64位整数，用于时间戳
- **FLOAT**: 单精度浮点数，用于电压、电流
- **DOUBLE**: 双精度浮点数，用于功率、能耗
- **TEXT**: 文本类型，用于设备名称、状态描述

## 数据操作示例

### 1. 数据插入示例

```java
// 插入充电桩状态数据
String insertSql = "INSERT INTO root.charging_station.station001.status " +
                   "(timestamp, voltage, current, power, temperature) " +
                   "VALUES (1640995200000, 220.5, 10.2, 2250.1, 25.3)";

SessionDataSetWrapper result = iotdbService.executeQueryStatement(insertSql);
```

### 2. 数据查询示例

#### SQL查询

```java
// 查询最近1小时的充电桩状态
String querySql = "SELECT voltage, current, power, temperature " +
                  "FROM root.charging_station.station001.status " +
                  "WHERE time >= now() - 1h";

SessionDataSetWrapper result = iotdbService.executeQueryStatement(querySql);
iotdbService.printQueryResults(result);
```

#### 原始数据查询

```java
// 查询指定时间范围的数据
List<String> paths = Arrays.asList(
    "root.charging_station.station001.status.voltage",
    "root.charging_station.station001.status.current"
);

long startTime = 1640995200000L; // 开始时间戳
long endTime = 1640998800000L;   // 结束时间戳
long timeout = 10000L;           // 超时时间

SessionDataSetWrapper result = iotdbService.executeRawDataQuery(
    paths, startTime, endTime, timeout);
```

### 3. 聚合查询示例

```java
// 查询平均功率
String avgPowerSql = "SELECT AVG(power) " +
                     "FROM root.charging_station.station001.status " +
                     "WHERE time >= now() - 1d " +
                     "GROUP BY (1h, 1h)";

// 查询最大电流
String maxCurrentSql = "SELECT MAX(current) " +
                       "FROM root.charging_station.station001.status " +
                       "WHERE time >= now() - 1h";
```

## 性能优化

### 1. 连接池优化

- **连接复用**: 使用SessionPool复用数据库连接
- **连接数控制**: 根据负载调整连接池大小
- **连接超时**: 设置合理的连接超时时间

### 2. 查询优化

- **索引使用**: 利用IoTDB的自动索引
- **时间范围**: 合理设置查询时间范围
- **字段选择**: 只查询需要的字段
- **批量操作**: 使用批量插入提高性能

### 3. 存储优化

- **数据压缩**: 启用IoTDB的数据压缩
- **存储组**: 合理设计存储组结构
- **数据分区**: 根据时间进行数据分区

## 监控和日志

### 1. 连接监控

- 监控连接池使用情况
- 监控数据库连接状态
- 监控查询执行时间

### 2. 性能监控

- 监控查询响应时间
- 监控数据插入速度
- 监控存储空间使用

### 3. 错误监控

- 监控连接异常
- 监控查询错误
- 监控数据格式错误

## 扩展功能

### 1. 支持的功能扩展

1. **数据备份**: 支持数据备份和恢复
2. **数据迁移**: 支持数据迁移和同步
3. **集群支持**: 支持IoTDB集群部署
4. **数据压缩**: 支持数据压缩和归档
5. **实时分析**: 支持实时数据分析和告警

### 2. 自定义扩展点

- 自定义数据模型
- 自定义查询接口
- 自定义数据转换器
- 自定义监控指标

## 故障排查

### 常见问题

1. **连接失败**: 检查网络连接和IoTDB服务状态
2. **查询超时**: 检查查询语句和网络延迟
3. **内存不足**: 检查连接池配置和JVM内存设置
4. **数据格式错误**: 检查数据插入格式和字段类型

### 调试方法

- 启用DEBUG日志级别
- 使用IoTDB CLI工具测试
- 检查网络连接状态
- 验证数据格式正确性

## 部署说明

### 启动顺序

1. 启动IoTDB服务器
2. 创建数据库和用户
3. 启动IoTDB模块应用
4. 验证连接和功能

### 环境要求

- **Java**: JDK 17+
- **IoTDB**: 0.13+
- **内存**: 建议4GB+
- **磁盘**: 根据数据量配置

## 最佳实践

### 1. 数据建模

- 合理设计时间序列命名结构
- 选择合适的数据类型
- 考虑数据查询模式
- 设计合理的存储组

### 2. 性能优化

- 使用连接池管理连接
- 合理设置查询时间范围
- 使用批量操作
- 定期清理历史数据

### 3. 数据管理

- 定期备份重要数据
- 监控存储空间使用
- 设置数据保留策略
- 实施数据质量检查

## 总结

IoTDB模块是充电桩系统的重要数据存储组件，专门用于处理时序数据的存储和查询。通过使用Apache IoTDB时序数据库，该模块能够高效地存储和管理充电桩设备产生的海量时序数据，支持复杂的数据查询和分析需求。模块采用连接池模式管理数据库连接，提供了完整的CRUD操作接口，具有良好的扩展性和维护性，为充电桩系统的数据管理提供了可靠的技术支撑。
