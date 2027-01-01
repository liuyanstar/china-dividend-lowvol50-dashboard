# 标普中国A股大盘红利低波50 · 估值看板

毛玻璃风格（iOS / Glassmorphism）单页看板，聚焦 **标普中国A股大盘红利低波50指数**（S&P China A-Share LargeCap Low Volatility High Dividend 50）。

## 功能

- 股息率（TTM）、市盈率 PE（TTM）、市净率 PB（LF）三张核心卡片
- 周期切换：6个月 / 1年 / 3年 / 5年 / 10年 / 全部
- 历史分位示意 + 估值走势图（Chart.js）
- 纯前端，无后端，可直接部署 GitHub Pages

## 重要说明

当前数值与分位为**演示数据**，参考 2026 年 12 月前后公开报道的近似水平。  
该指数完整历史估值序列在免费公开渠道较难稳定获取，正式使用请自行接入 Wind、中证、标普官方或自建数据源。

## 本地预览

直接用浏览器打开 `index.html`，或使用任意静态服务器：

```bash
npx serve .
```

## GitHub Pages

1. 仓库 Settings → Pages → Source 选择 `Deploy from a branch`
2. Branch 选 `main`，文件夹 `/ (root)`
3. 保存后约 1 分钟可访问：  
   `https://liuyanstar.github.io/china-dividend-lowvol50-dashboard/`

## 后续扩展

确认效果后可继续添加：中证红利、中证红利低波、红利低波100、沪深300红利低波等指数，并统一周期与分位口径。

---

仅供学习与展示，不构成投资建议。
