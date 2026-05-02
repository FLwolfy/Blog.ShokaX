hexo.extend.filter.register('after_render:html', function (str, data) {
  if ((data.path || '') !== 'stats/index.html') return str;

  const buildPath = (rawPath, mergeByRoot, root) => {
    let raw = (rawPath || '').toString().replace(/index\.html$/i, '').trim();
    if (!raw.startsWith('/')) raw = '/' + raw;
    if (!raw.endsWith('/')) raw += '/';
    if (raw === '//') return '/';

    if (mergeByRoot) return raw;

    const rootNoTrailing = ((root || '/').toString().startsWith('/') ? (root || '/').toString() : `/${root || '/'}`).replace(/\/+$/, '');
    if (!rootNoTrailing || rootNoTrailing === '/') return raw;
    if (raw === rootNoTrailing || raw.startsWith(rootNoTrailing + '/')) return raw;
    return `${rootNoTrailing}${raw}`;
  };

  const mergeByRoot = hexo.theme.config.waline?.mergeByRoot !== false;
  const root = hexo.config.root || '/';
  const rawServerURL = hexo.theme.config.waline.serverURL || '';
  const normalizedServerURL = (() => {
    const trimmed = String(rawServerURL).trim().replace(/\/+$/, '');
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  })();

  const posts = hexo.locals.get('posts').toArray();
  const pageviewSpans = posts.map(post => {
    const postPath = buildPath(post.path || '', mergeByRoot, root);
    const spanId = 'waline-pv-' + post.slug.replace(/[^\w-]/g, '-');
    return `  <span id="${spanId}" class="waline-pageview-count" data-path="${postPath}" data-title="${post.title || ''}"></span>\n`;
  }).join('');
  const commentSpans = posts.map(post => {
    const postPath = buildPath(post.path || '', mergeByRoot, root);
    const spanId = 'waline-cmt-' + post.slug.replace(/[^\w-]/g, '-');
    return `  <span id="${spanId}" class="waline-comment-count" data-path="${postPath}" data-title="${post.title || ''}"></span>\n`;
  }).join('');

  const injectHTML = `
<!-- ===== Waline Stats Fetch Start ===== -->
<div id="postViewContainer" style="display:none;">
${pageviewSpans}</div>
<div id="postCommentCountContainer" style="display:none;">
${commentSpans}</div>
<script type="module">
  import { pageviewCount } from 'https://unpkg.com/@waline/client@v3/dist/pageview.js';
  import { commentCount } from 'https://unpkg.com/@waline/client@v3/dist/comment.js';
  const serverURL = ${JSON.stringify(normalizedServerURL)};

  window.siteData.postViewCounts = {};
  window.siteData.postCommentCounts = {};

  pageviewCount({
    serverURL,
    selector: '#postViewContainer .waline-pageview-count',
    update: false
  });
  commentCount({
    serverURL,
    selector: '#postCommentCountContainer .waline-comment-count',
    update: false
  });

  const watchContainer = (containerId, cls, targetObjName) => {
    const container = document.getElementById(containerId);
    if (!container) return;
    const spans = container.querySelectorAll('.' + cls);
    let remaining = spans.length;
    spans.forEach(span => {
      const observer = new MutationObserver(() => {
        const val = parseInt(span.innerText);
        if (!isNaN(val)) {
          window.siteData[targetObjName][span.dataset.title] = val;
          observer.disconnect();
          remaining--;
          if (remaining <= 0) container.remove();
        }
      });
      observer.observe(span, { childList: true, characterData: true, subtree: true });
    });

  };

  watchContainer('postViewContainer', 'waline-pageview-count', 'postViewCounts');
  watchContainer('postCommentCountContainer', 'waline-comment-count', 'postCommentCounts');
</script>
`;

  return str.replace(/<\/body>/i, injectHTML + '\n</body>');
});
