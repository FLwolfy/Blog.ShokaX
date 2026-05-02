---
title: 本站统计信息
date: 2025-10-09 16:42:36

footer: false
comment: false
toc: false
---

## 文章发布日历

- 这里展示的是我的文章的**日历统计图📅**～
  日历图展示了我的文章发布频率，让大家直观地看到哪段时间更新比较活跃，也能知道站主到底在不在鸽🐦～

---

{% echarts postCalendar %}
{
  title: {
    text: '文章发布日历 ' + ${(new Date()).getFullYear()},
    left: 'center',
    textStyle: {
      color: cssVars['--grey-6'],
      fontSize: 20,
      fontWeight: 'bold'
    }
  },
  tooltip: {
    formatter: function (p) {
      return p.data[0] + ' : ' + p.data[1] + ' 篇文章';
    }
  },
  visualMap: {
    min: 0,
    max: 10,
    type: 'piecewise',
    orient: 'horizontal',
    left: 'center',
    bottom: 60,
    textStyle: {
        color: cssVars['--text-color'], 
        fontSize: 12,
        fontWeight: 'bold',
    },
    textGap: 5,
    pieces: [
        { min: 1, max: 1, color: '#db9dccff', label: '1' },
        { min: 2, max: 2, color: '#c057c2ff', label: '2' },
        { min: 3, max: 3, color: '#a73085ff', label: '3' },
        { min: 4, max: 4, color: '#7c1746ff', label: '4' }
    ],
    itemGap: 15
  },
  calendar: {
    top: 80,
    left: 30,
    right: 30,
    cellSize: (function(){
      const container = document.getElementById('chart-postCalendar');
      const width = container.clientWidth;
      const height = container.clientHeight;
      return [width / 53, height / 20];
    })(),
    range: (new Date()).getFullYear().toString(),
    itemStyle: { 
      borderWidth: 1,
      borderColor: cssVars['--grey-4'],
      color: cssVars['--grey-2'],
    },
    splitLine: {
        show: true,
        lineStyle: {
            width: 2,
            color: cssVars['--grey-7']
        }
    },
    monthLabel: {
        show: true,
        color: cssVars['--text-color'],
        fontSize: 12,
        fontWeight: 'bold'
    },
    dayLabel: {
        show: true,
        color: cssVars['--text-color'],
        fontSize: 12,
        fontWeight: 'bold'
    }
  },
  series: [{
    type: 'heatmap',
    coordinateSystem: 'calendar',
    data: Object.entries(window.siteData.dates)
      .filter(([date]) => date.startsWith((new Date()).getFullYear().toString()))
      .map(([date, count]) => [date, count])
  }]
}
{% endecharts %}

## 文章信息统计

- 这里展示的是我的文章的**统计小角落📊**～
  上方的柱状图列出了访问量前 8 的热门文章；下方的折线图则绘制出了前 8 评论热度的文章，让你轻松了解大家最喜欢看的内容和评论讨论最多的文章。希望大家能快速了解我的文章动态，也能发现一些热门或是宝藏文章～

---

{% echarts topPosts %}
(() => {
  const topPostsPairs = Object.entries(window.siteData.postViewCounts || {})
    .filter(([k]) => !k.startsWith('__'))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const topPostsTitles = topPostsPairs.map(([k]) => k);
  const topPostsValues = topPostsPairs.map(([_, v]) => v);
  const getTopPostsLabel = (value) => {
    const chartEl = document.getElementById('chart-topPosts');
    const chartWidth = chartEl && chartEl.clientWidth ? chartEl.clientWidth : 800;
    const itemCount = Math.max(1, topPostsTitles.length);
    const perItemWidth = Math.max(24, (chartWidth - 120) / itemCount);
    const maxLen = Math.max(4, Math.min(12, Math.floor((perItemWidth - 24) / 12)));
    const text = String(value || '');
    return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
  };
  return {
  title: {
    text: '文章浏览量 Top 8',
    left: 'center',
    textStyle: {
      color: cssVars['--grey-6'],
      fontSize: 20,
      fontWeight: 'bold'
    }
  },
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' }
  },
  xAxis: {
    type: 'category',
    data: topPostsTitles,
    axisLabel: {
      rotate: 0,
      align: 'center',
      verticalAlign: 'top',
      margin: 30,
      color: cssVars['--text-color'],
      fontSize: 12,
      fontWeight: 'normal',
      interval: 0,
      padding: [0, 6, 0, 6],
      formatter: function (value) {
        return getTopPostsLabel(value);
      }
    }
  },
  yAxis: {
    type: 'value',
    axisLabel: {
      color: cssVars['--text-color'],
      fontSize: 12
    }
  },
  series: [{
    type: 'bar',
    data: topPostsValues,
    itemStyle: {
      color: cssVars['--color-aqua']
    },
    label: {
      show: true,
      position: 'top',
      color: cssVars['--text-color'],
      fontSize: 12
    }
  }]
};
})()
{% endecharts %}

{% echarts topComments %}
(() => {
  const topCommentsPairs = Object.entries(window.siteData.postCommentCounts || {})
    .filter(([k]) => !k.startsWith('__'))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const topCommentsTitles = topCommentsPairs.map(([k]) => k);
  const topCommentsValues = topCommentsPairs.map(([_, v]) => v);
  const getTopCommentsLabel = (value) => {
    const chartEl = document.getElementById('chart-topComments');
    const chartWidth = chartEl && chartEl.clientWidth ? chartEl.clientWidth : 800;
    const itemCount = Math.max(1, topCommentsTitles.length);
    const perItemWidth = Math.max(24, (chartWidth - 120) / itemCount);
    const maxLen = Math.max(4, Math.min(12, Math.floor((perItemWidth - 24) / 12)));
    const text = String(value || '');
    return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
  };
  return {
  title: {
    text: '文章评论量 Top 8',
    left: 'center',
    textStyle: {
      color: cssVars['--grey-6'],
      fontSize: 20,
      fontWeight: 'bold'
    }
  },
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' }
  },
  xAxis: {
    type: 'category',
    data: topCommentsTitles,
    axisLabel: {
      rotate: 0,
      align: 'center',
      verticalAlign: 'top',
      margin: 30,
      color: cssVars['--text-color'],
      fontSize: 12,
      fontWeight: 'normal',
      interval: 0,
      padding: [0, 6, 0, 6],
      formatter: function (value) {
        return getTopCommentsLabel(value);
      }
    }
  },
  yAxis: {
    type: 'value',
    axisLabel: {
      color: cssVars['--text-color'],
      fontSize: 12
    }
  },
  series: [{
    type: 'line',
    data: topCommentsValues,
    itemStyle: {
      color: cssVars['--color-aqua']
    },
    label: {
      show: true,
      position: 'top',
      color: cssVars['--text-color'],
      fontSize: 12
    },
    smooth: true
  }]
};
})()
{% endecharts %}

## 分类标签统计

- 这里展示的是我的网站文章分类和标签的可视化，是本站的**柄图小角落🎨**～
  上方的分类统计采用饼图形式，清晰显示了每类文章的数量分布，让你一眼就能看到哪些主题更丰富；下方的标签统计则用环形玫瑰图，根据标签出现的频率拉伸扇区高度，让热门标签一目了然。

---

{% echarts categoryPie %}
{
  title: {
    text: '文章分类统计',
    left: 'center',
    textStyle: {
      color: cssVars['--grey-6'],
      fontSize: 20,
      fontWeight: 'bold'
    }
  },
  legend: {
    type: 'scroll',
    orient: 'horizontal',
    bottom: 28,
    left: 'center',
    textStyle: {
        color: cssVars['--text-color'],
        fontSize: 12
    }
  },
  tooltip: { trigger: 'item' },
  series: [{
    type: 'pie',
    center: ['50%', '44%'],
    radius: '45%',
    data: window.siteData.categories.map(c => ({ name: c.name, value: c.count })),
    label: {
      color: cssVars['--text-color'],
      fontSize: 14,
      fontWeight: 'bold'
    }
  }],
  media: [
    {
      query: { maxWidth: 768 },
      option: {
        legend: {
          bottom: 0,
          textStyle: { fontSize: 10 }
        },
        series: [{
          center: ['50%', '40%'],
          radius: '38%',
          label: { fontSize: 11 }
        }]
      }
    }
  ]
}
{% endecharts %}

{% echarts tagsRose %}
{
  title: {
    text: '文章标签统计',
    left: 'center',
    textStyle: {
      color: cssVars['--grey-6'],
      fontSize: 20,
      fontWeight: 'bold'
    }
  },
  legend: {
    type: 'scroll',
    orient: 'horizontal',
    bottom: 0,
    left: 'center',
    textStyle: {
        color: cssVars['--text-color'],
        fontSize: 12
    }
  },
  tooltip: { trigger: 'item' },
  series: [{
    type: 'pie',
    center: ['50%', '44%'],
    radius: ['16%', '58%'],
    roseType: 'area',
    data: window.siteData.tags.map(t => ({ name: t.name, value: t.count })),
    label: {
      color: cssVars['--text-color'],
      fontSize: 14,
      fontWeight: 'bold'
    }
  }],
  media: [
    {
      query: { maxWidth: 768 },
      option: {
        legend: {
          bottom: 0,
          textStyle: { fontSize: 10 }
        },
        series: [{
          center: ['50%', '40%'],
          radius: ['14%', '50%'],
          label: { fontSize: 11 }
        }]
      }
    }
  ]
}
{% endecharts %}
