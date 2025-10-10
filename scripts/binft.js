hexo.extend.filter.register('theme_inject', function(injects) {
  // 只在首页注入
  const homePage = hexo.locals.get('pages').toArray().some(page => page.path === 'index.html');
  if (homePage) {
    injects.bodyEnd.file('binft', 'layout/binft.pug', {}, { cache: false });
  }
});
