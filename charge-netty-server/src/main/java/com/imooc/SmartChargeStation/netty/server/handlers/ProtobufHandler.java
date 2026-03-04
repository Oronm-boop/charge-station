package com.imooc.SmartChargeStation.netty.server.handlers;

import com.imooc.SmartChargeStation.netty.server.utils.HTTPUtils;
import com.zhangyt.mqtt.message.ChargePayload;
import com.zhangyt.mqtt.protobuf.ChargingCmdProtobuf;
import io.netty.channel.ChannelHandlerContext;
import io.netty.channel.SimpleChannelInboundHandler;
import lombok.extern.slf4j.Slf4j;

/**
 * author: Imooc
 * description: 专门处理Protobuf反序列之后的数据
 * date: 2025
 */

@Slf4j
public class ProtobufHandler extends SimpleChannelInboundHandler<ChargingCmdProtobuf.ChargingCmd> {
    @Override
    protected void channelRead0(
            ChannelHandlerContext channelHandlerContext,
            ChargingCmdProtobuf.ChargingCmd chargingCmd) throws Exception {

        log.info(">>>>>微信小程序发送的充电指令："+chargingCmd.getCmd());

        //采用OKHTTP类库去调用mqtt客户端模块的发送消息API

        String cmd = chargingCmd.getCmd();
        //取第一个字符
        char chatStr = cmd.charAt(0);
        log.info(">>>>>充电指令的第1个字符："+chatStr);
        //转换为byte
        byte cmdByte = (byte)chatStr;
        log.info(">>>>>充电指令转换为byte："+cmdByte);

        //私有协议的实体类
        ChargePayload chargePayload =  new ChargePayload();
        chargePayload.setCmd(cmdByte);

        /* **********************
         *
         * 16进制相比于json：
         *
         * 1. 比Json更加紧凑，传输效率更高，占用带宽更少
         * 2. 比Json编解码的速度更快
         * 3. 嵌入式硬件设备内存比较小，16进制比Json占用内存更少
         * 4. 嵌入式硬件设备性能不高，16进制比Json对于设备的计算能力要求更低
         *
         *
         *  如何发送16进制报文：
         *
         * 思路：将16进制的字符串转换为字节组
         *      MQTT客户端将字节组发送出去
         *
         * *********************/

        //请求mqtt发送api
        HTTPUtils.doPOST(chargePayload);

    }
}
