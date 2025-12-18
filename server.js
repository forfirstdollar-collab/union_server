const express = require('express');
const AV = require('leancloud-storage');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// ！！！关键修改：从环境变量读取配置，不再写死 ！！！
AV.init({
  appId: process.env.LEANCLOUD_APP_ID,     // 从你刚设置的环境变量读取
  appKey: process.env.LEANCLOUD_APP_KEY,   // 从你刚设置的环境变量读取
  serverURL: process.env.LEANCLOUD_API_SERVER // 从你刚设置的环境变量读取
});

// 1. 数据查询接口
app.post('/api/data', async (req, res) => {
  try {
    const { dataset, search, page = 1, size = 1000 } = req.body;
    const query = new AV.Query('Union');

    if (dataset && dataset !== 'all') {
      query.equalTo('dataset_name', dataset);
    }
    if (search) {
      const pattern = new RegExp(search, 'i');
      query.or([
        new AV.Query('Union').matches('merchant_name', pattern),
        new AV.Query('Union').matches('mid', pattern),
        new AV.Query('Union').matches('location', pattern)
      ]);
    }

    query.descending('createdAt');
    query.limit(size);
    query.skip((page - 1) * size);

    const results = await query.find();
    const data = results.map(item => ({
      id: item.id,
      merchantName: item.get('merchant_name'),
      mid: item.get('mid'),
      commission: item.get('commission'),
      location: item.get('location'),
      dataset: item.get('dataset_name'),
      searchCount: item.get('search_count'),
      note: item.get('note'),
      collectedAt: item.get('collected_at')?.toISOString() || item.createdAt.toISOString(),
      createdAt: item.createdAt
    }));

    res.json({ success: true, data });
  } catch (error) {
    console.error('查询失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 2. 管理员登录接口
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const ADMIN_EMAIL = '529478552@qq.com'; // 管理员邮箱固定
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD; // 密码从环境变量读取！

  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    res.json({ success: true, isAdmin: true, name: '张临霄' });
  } else {
    res.status(401).json({ success: false, error: '邮箱或密码错误' });
  }
});

// 3. 一个简单的健康检查接口（用于测试）
app.get('/', (req, res) => {
  res.send('Union Data Proxy Server is running.');
});

const PORT = parseInt(process.env.LEANCLOUD_APP_PORT) || 3000;
app.listen(PORT, () => {
  console.log(`安全代理服务已启动，端口：${PORT}`);
});