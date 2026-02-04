import { defineConfig } from 'vitepress'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  title: 'AbyssalRealm',
  description: 'AR-Kermit\'s Personal Space',
  srcDir: '.',
  lang: 'zh-CN',
  lastUpdated: true,
  ignoreDeadLinks: true,

  themeConfig: {
    siteTitle: 'AbyssalRealm',
    logo: '/favicon.svg',
    nav: [
      { text: '首页', link: '/' },
      { text: '博客', link: '/blog/' },
      { text: '关于', link: '/about/' },
      { text: '联系', link: '/contact/' }
    ],

    sidebar: {
      '/blog/': [
        {
          text: '📝 技术文章',
          items: [
            { text: '欢迎来到 AbyssalRealm', link: '/blog/posts/welcome' },
            { text: '我的技术栈', link: '/blog/posts/tech-stack' }
          ]
        }
      ]
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/AR-Kermit' },
      { icon: 'twitter', link: 'https://twitter.com/AR_Kermit' },
      { icon: 'mail', link: 'mailto:ar-kermit@example.com' }
    ],

    footer: {
      message: 'AbyssalRealm - 探索深海的无限可能',
      copyright: '© 2024 AR-Kermit. All Rights Reserved.'
    },

    search: {
      provider: 'local'
    },

    outline: 'deep'
  },

  vite: {
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'docs/.vitepress/theme')
      }
    }
  },

  appearance: 'dark'
})
