import com.zhangyt.IoTDBApplication;
import com.zhangyt.config.IotDBSessionConf;
import com.zhangyt.service.IoTDBService;
import com.zhangyt.utils.IoTDBUtils;
import jakarta.annotation.Resource;
import org.apache.iotdb.isession.pool.SessionDataSetWrapper;
import org.apache.iotdb.session.pool.SessionPool;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(classes = IoTDBApplication.class,webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class IotDBSessionConfTest {

    @Resource
    private IoTDBService ioTDBService;

    /**
     * author: Imooc
     * description: 测试iotdb Session初始化
     * @param :
     * @return void
     */
    @Test
    void testSessionConf() {

        SessionDataSetWrapper sessionDataSetWrapper = ioTDBService.executeQueryStatement("select * from root.imooc.**");
        //获取数据
        ioTDBService.printQueryResults(sessionDataSetWrapper);

    }


}