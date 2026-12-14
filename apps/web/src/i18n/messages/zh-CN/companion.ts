import type { Messages } from "../pt-BR";

export const companion: Messages["companion"] = {
  label: "小助手",
  botHint: "小助手。点按获取新提示。",
  previous: "上一条提示",
  next: "下一条提示",
  recommend: "推荐",
  recommendation: (kind, title) => `推荐（${kind}）：${title}`,
  tips: {
    posts: { text: "我在这里写了一些文章，想看看吗？", label: "阅读文章" },
    projects: { text: "想看看我做了什么吗？", label: "查看项目" },
    message: { text: "有合作提议或问题吗？", label: "写留言" },
    about: { text: "想先了解我是谁？", label: "打开“关于”" },
    resume: { text: "想看简历吗？", label: "查看简历" },
    search: { text: "在找特定的内容吗？", label: "搜索 (Ctrl K)" },
    shortcuts: { text: "你知道有键盘快捷键吗？", label: "查看快捷键" },
    searchPosts: { text: "在找某个主题？搜索可以找到文章里的段落。", label: "搜索 (Ctrl K)" },
    messageProjects: { text: "喜欢某个项目吗？告诉我你的想法。", label: "写留言" },
    resumeContact: { text: "想先阅读再写信？简历只需一次点击。", label: "查看简历" },
    projectsResume: { text: "想看实际效果？项目都有演示和代码。", label: "查看项目" },
  },
};
