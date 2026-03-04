package com.imooc.SmartChargeStation.demo;

import com.imooc.SmartChargeStation.demo.netty.NettyServer;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * author: Imooc
 * description: Netty启动类
 * date: 2024
 */

/* **********************
 *
 * Netty的启动方式：
 *
 * 1. 使用接口CommandLineRunner
 * 2. 使用@PostConStruct (Spring容器管理)
 *
 * CommandLineRunner:
 * SpringBoot提供的作为数据的预加载，
 * 当SpringBoot启动的时候，
 * 这个接口是会跟随SpringBoot执行代码逻辑，
 * 这个接口只会执行一次
 *
 *
 *
 * *********************/

@SpringBootApplication
//启动线程池
@EnableAsync
public class NettyApplication {
    public static void main(String[] args) {
        SpringApplication.run(NettyApplication.class,args);
        System.out.println("SpringBoot Start....(验证Netty是否阻塞SpringBoot主线程序)");
    }

}
