hexo.extend.filter.register('theme_inject', function(injects) {
    injects.bodyEnd.file('fish','layout/fish.pug',{}, {cache: false});
});