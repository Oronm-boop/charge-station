//连接地址
export const MQTT_URL = '127.0.0.1:1883/mqtt'
//用户名
const MQTT_USERNAME = 'admin'
//密码
const MQTT_PASSWORD = 'imooc2024'

export const MQTT_OPTIONS = {
    connectTimeout: 5000,
    clientId: '',
    username: MQTT_USERNAME,
    password: MQTT_PASSWORD,
    clean: false
}
