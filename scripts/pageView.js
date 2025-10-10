hexo.extend.filter.register('after_render:html', function (str, data) {
  // 只在 /stats/ 页面注入
  const pagePath = data.path || '';
  if (pagePath !== 'stats/index.html') return str;

  // 生成所有文章的 span 标签
  const posts = hexo.locals.get('posts').toArray();
  const spans = posts.map(post => {
    const postPath = ('/' + (post.path || '')).replace(/^\/+/, '/').replace(/index\.html$/, '');
    const postTitle = post.title || '';
    const spanId = 'waline-pv-' + post.slug.replace(/[^\w-]/g, '-');
    return `  <span id="${spanId}" class="waline-pageview-count" data-path="${postPath}" data-title="${postTitle}"></span>\n`;
  }).join('');

  // 根据 Server URL 注入 Waline Pageview 统计脚本
  const serverURL = hexo.theme.config.waline.serverURL || '';
  const injectHTML = `
<!-- ===== Waline Pageview Injector Start ===== -->
<div id="postViewContainer" style="display:none;">
${spans}</div>
<script type="module">
  import { pageviewCount } from 'https://unpkg.com/@waline/client@v3/dist/pageview.js';

  // -------------------------------
  // 调用 Waline 填充浏览量
  // -------------------------------
  pageviewCount({
    serverURL: ${JSON.stringify(serverURL)},
    selector: '#postViewContainer .waline-pageview-count',
    update: false
  });

  // -------------------------------
  // 监听所有 span 的子节点变化，把结果写入 siteData.postViewCounts
  // -------------------------------
  window.siteData.postViewCounts = {};

  const container = document.getElementById('postViewContainer');
  if (container) {
    const spans = container.querySelectorAll('.waline-pageview-count');
    let remaining = spans.length;

    spans.forEach(span => {
      const observer = new MutationObserver(() => {
        const val = parseInt(span.innerText);
        if (!isNaN(val)) {
          window.siteData.postViewCounts[span.dataset.title] = val;
          observer.disconnect();
          remaining--;
          if (remaining <= 0) {
            container.remove();
          }
        }
      });
      observer.observe(span, { childList: true, characterData: true, subtree: true });
    });
  }
</script>
`;

  return str.replace(/<\/body>/i, injectHTML + '\n</body>');
});
