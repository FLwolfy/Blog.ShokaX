hexo.extend.filter.register('theme_inject', function(injects) {
    injects.bodyEnd.file('live2d','layout/live2d.pug',{}, {cache: false});
});