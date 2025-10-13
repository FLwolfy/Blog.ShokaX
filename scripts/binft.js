hexo.extend.filter.register('theme_inject', function(injects) {
  injects.bodyEnd.file('binft', 'layout/binft.pug', {}, { cache: false });
});
