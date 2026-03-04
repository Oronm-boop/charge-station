package com.imooc.SmartChargeStation.netty.server.websocket;

import io.netty.bootstrap.ServerBootstrap;
import io.netty.buffer.ByteBuf;
import io.netty.buffer.Unpooled;
import io.netty.channel.*;
import io.netty.channel.nio.NioEventLoopGroup;
import io.netty.channel.socket.nio.NioServerSocketChannel;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

/**
 * author: Imooc
 * description: Netty 服务端固定模板
 * date: 2024
 */

@Component
@Order(1)
@Slf4j
public class WebSocketServ implements CommandLineRunner{

    private NioEventLoopGroup boss;
    private NioEventLoopGroup worker;

    private Channel channel;

    /* **********************
     *
     * @Value不起作用：
     *
     * 1. 没有加上@Component
     * 2. 变量是static类型
     *
     * *********************/
    @Value("${Netty.server.port}")
    private int port;


    /**
     * author: Imooc
     * description: Netty Server以另一个线程启动
     * @param args:
     * @return void
     */
    @Async
    @Override
    public void run(String... args) throws Exception {
        start();
    }


    /**
     * author: Imooc
     * description: Netty启动
     * @param :
     * @return void
     */

    public void start() {

        /* **********************
         *
         *
         * Netty 对于NIO(主从Reactor模型) 的深度封装
         *
         * 1. NioEventLoop : 网络指挥官
         * 2. Channel：快递小哥
         * 3. ChannelPipeline：工作流水线
         * 4. ChannelHandler: 流水线上员工
         * 5. ByteBuf：数据容器
         *
         * *********************/

        //处理网络请求
        boss = new NioEventLoopGroup();
        //处理网络IO
        worker = new NioEventLoopGroup();

        /* **********************
         *
         * Bootstrap中文名称是“引导”
         * ServerBootstrap对象起到的作用：
         * Netty整个程序的组件初始化，启动，服务器连接等等的一个引导作用，
         * ServerBootstrap相当于一条主线，把Netty的主要组件串联起来
         *
         *
         * *********************/

        ServerBootstrap bootstra = new ServerBootstrap();
        bootstra
                //配置NioEventLoop
                .group(boss,worker)
                /* **********************
                 *
                 * SocketChannel表示
                 * 基于Socket通讯的通道
                 * 监听TCP连接
                 *
                 * *********************/

                //配置Channel
                .channel(NioServerSocketChannel.class)

                //设置指定大小的接收缓冲区（TCP）
                .option(ChannelOption.SO_RCVBUF, 3)

                //将ChannelHandler添加上ChannelPipeline
                .childHandler( new ImmoocChannelInit());

        /* **********************
         *
         * Netty所有操作都是异步的
         * 会返回Future对象
         * 可以利用这个对象可以实现异步操作的通知
         *
         * *********************/

        //绑定服务器直到绑定成功为止
        ChannelFuture future = null;
        try {
            /* **********************
             *
             * bind(port).sync()是阻塞方法，
             * 但是这个阻塞只是短暂的，
             * 它只是阻塞了Netty服务端的初始化的期间
             * Netty服务端的初始化完成，这个阻塞方法就完成了
             *
             * *********************/
            future = bootstra.bind(port).sync();
            log.info(">>>>>Netty (websocket)服务器监听的端口：{}",port);
            if(future.isSuccess()) {
                log.info(">>>>>Netty 服务器启动成功");
            }
            future.channel().closeFuture().sync();
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }finally {

            log.info(">>>>>Netty服务端关闭....");
            //优雅关闭组件

//            if(boss != null)
//                boss.shutdownGracefully();
//            if(worker != null)
//                worker.shutdownGracefully();
//            if(channel != null)
//                channel.closeFuture();

            destory();

        }

    }

    /* **********************
     *
     * @PreDestroy的作用：
     *
     * 对象销毁之前会执行@PreDestroy所修饰的方法
     *
     * *********************/


    /**
     * author: Imooc
     * description: Netty 关闭
     * @param :
     * @return void
     */
    @PreDestroy
    public void destory() {

        try {
            if(boss != null)
                boss.shutdownGracefully().sync();
            if(worker != null)
                worker.shutdownGracefully().sync();
            if(channel != null)
                channel.closeFuture().syncUninterruptibly();
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }


}
