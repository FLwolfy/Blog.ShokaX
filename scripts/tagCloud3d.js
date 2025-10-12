hexo.extend.filter.register('theme_inject', function(injects) {
    injects.bodyEnd.file('tagCloud3d','layout/tagCloud3d.pug',{}, {cache: false});
});