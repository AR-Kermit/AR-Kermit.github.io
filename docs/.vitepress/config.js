export default {
  title: 'AbyssalRealm',
  description: 'AR-Kermit的数字领域',
  
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '博客', link: '/blog/' },
      { text: '关于', link: '/about' },
      { text: '联系', link: '/contact' }
    ],

    sidebar: {
      '/blog/': [
        {
          text: '博客文章',
          items: [
            { text: '欢迎来到 AbyssalRealm', link: '/blog/posts/welcome' },
            { text: '我的技术栈', link: '/blog/posts/tech-stack' }
          ]
        }
      ]
    }
  },

  // Ignore dead links for now
  ignoreDeadLinks: true
}