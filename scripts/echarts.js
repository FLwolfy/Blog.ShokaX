// scripts/echarts.js
hexo.extend.tag.register('echarts', function (args, content) {
  // 自动生成唯一 id，如果用户没有指定
  const baseId = args[0] || 'chart';
  const uniqueId = baseId + '_' + Math.floor(Math.random() * 1000000);
  const optionString = content.replace(/\n/g, '');

  return `
<div id="chart-${uniqueId}" style="width:100%;height:400px;"></div>

<script>
(function() {
  // -------------------------------
  // 全局只加载一次 ECharts
  // -------------------------------
  function loadECharts(callback) {
    if (window._echarts_loaded) {
      callback();
      return;
    }
    const script = document.createElement('script');
    script.src = "https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js";
    script.onload = function() {
      window._echarts_loaded = true;
      callback();
    };
    document.head.appendChild(script);
  }

  loadECharts(function() {
    // -------------------------------
    // 直接在 siteData 中注入 Hexo 数据
    // -------------------------------
    const siteData = {
      categories: ${JSON.stringify(hexo.database.model('Category').toArray().map(c => ({ name: c.name, count: c.length })))},
      tags: ${JSON.stringify(hexo.database.model('Tag').toArray().map(t => ({ name: t.name, count: t.length })))},
      dates: ${JSON.stringify(hexo.database.model('Post').toArray().reduce((acc, p) => (acc[p.date.format('YYYY-MM-DD')] = (acc[p.date.format('YYYY-MM-DD')]||0)+1, acc), {}))}
    };

    // -------------------------------
    // 获取 CSS 变量
    // -------------------------------
    let cssVars = {};
    function updateCSSVars() {
      const styles = getComputedStyle(document.documentElement);
      for (let i = 0; i < styles.length; i++) {
        const name = styles[i];
        if (name.startsWith('--')) cssVars[name] = styles.getPropertyValue(name).trim();
      }
    }
    updateCSSVars();

    // -------------------------------
    // 初始化图表
    // -------------------------------
    const chartEl = document.getElementById('chart-${uniqueId}');
    const chart = echarts.init(chartEl, null, { renderer: 'svg', devicePixelRatio: window.devicePixelRatio });

    function renderChart() {
      let option;
      try {
        option = eval('(' + \`${optionString}\` + ')');
      } catch (e) {
        console.error('ECharts option JSON parse error:', e);
        return;
      }
      chart.setOption(option, true);
    }

    renderChart();

    // -------------------------------
    // 监听主题变化
    // -------------------------------
    const observer = new MutationObserver(() => {
      updateCSSVars();
      renderChart();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // -------------------------------
    // 窗口 resize
    // -------------------------------
    window.addEventListener('resize', () => {
      chart.resize();
      renderChart();
    });
  });
})();
</script>
  `;
}, { ends: true });
