hexo.extend.filter.register('theme_inject', function(injects) {
    injects.bodyEnd.file('sakura','layout/sakura.pug',{}, {cache: false});
});