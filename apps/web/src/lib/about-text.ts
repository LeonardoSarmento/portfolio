import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/react";

import { ABOUT } from "./about";

/**
 * The words of lib/about.ts in the other languages: only text, in the same order as the original lists, so
 * adding a timeline item or a project there is one entry here (the compiler checks the shape, the test the counts).
 * pt-BR is `ABOUT` itself. These are translations of the author's own text and are theirs to review.
 */
export type AboutText = {
  headline: string;
  tagline: string;
  availableFor: string;
  intro: string;
  focus: string;
  work: string;
  role: string;
  city: string;
  /** The note of each tool, in the order of `ABOUT.tools`. */
  tools: Array<string>;
  languages: Array<{ name: string; level: string }>;
  rdProjects: Array<{ title: string; summary: string }>;
  timeline: Array<{ title: string; place: string; location?: string; notes: Array<string> }>;
  practices: { summary: string; resume: Array<{ label: string; text: string }>; groups: Array<{ title: string; items: Array<string> }> };
  /** What each repository is about, by repository name. */
  repos: Record<string, string>;
};

const enUS: AboutText = {
  headline: "Hi, I'm Leonardo",
  tagline: "Software Developer · React, React Native and TypeScript",
  availableFor: "freelance, contract work and the like",
  intro:
    "Full-stack software engineer focused on React, React Native, TypeScript and NestJS. I have experience with scalable web and mobile applications, offline-first architectures, Bluetooth (BLE) integrations, corporate dashboards and high-performance PWAs. I worked on projects for five organizations, supporting initiatives that secured more than R$ 1.4 million in funding. I care about software architecture, clean code, user experience and business-driven technology solutions.",
  focus: "Front end and mobile, with cloud architecture",
  work:
    "I currently work on a React Native project for occupational health, which collects data from Bluetooth sensors and shows real-time charts. I also took part in building a management system for health-sector companies, focused on analysing employees' mental health data.",
  role: "Software Developer (mid-level) at Instituto SENAI de Tecnologia – Operational Efficiency",
  city: "Vitória, ES, Brazil",
  tools: ["routes, data, lists", "end-to-end types", "web and mobile (React Native, Expo)", "REST APIs", "this site's API, at the edge", "this site's deploy and database"],
  languages: [
    { name: "Portuguese", level: "understands, speaks, reads and writes well" },
    { name: "English", level: "understands and reads well; speaks and writes reasonably" },
    { name: "Spanish", level: "understands reasonably; speaks, reads and writes a little" },
  ],
  rdProjects: [
    { title: "Eco-efficient innovation: studies for producing vehicles that run on sustainable fuels", summary: "A simulation platform that helps decide the most suitable vehicle, considering geography, energy infrastructure, regional traffic and route preferences." },
    { title: "BPMN process management system and dynamic form renderer", summary: "A system to manage BPMN processes and a web application that builds a visual form from the data it receives." },
    { title: "PPE management and monitoring system", summary: "Monitoring of field safety risks from the data collected by the multisensory garment, to support occupational safety and health professionals' decisions." },
    { title: "Predictive multisensory risk garment: wireless multisensor device", summary: "A garment with up to six sensors that warns the worker when levels leave the normal range and sends the data to a control centre." },
  ],
  timeline: [
    {
      title: "Software Developer (mid-level)",
      place: "Instituto SENAI de Tecnologia – Operational Efficiency",
      notes: [
        "Delivery of strategic projects in an agile environment, aligning business goals and technical implementation.",
        "Gathering, refining and validating requirements with stakeholders, turning complex needs into practical, scalable solutions.",
        "Evolution of existing applications: usability, performance and user experience.",
        "Technologies: React.js, TypeScript, TanStack Query, NestJS, agile methodologies and software architecture.",
      ],
    },
    {
      title: "Software Developer",
      place: "IEL (Inova Talentos program)",
      location: "Vitória, ES · hybrid",
      notes: [
        "Front end and mobile apps with React, React Native, TypeScript, Expo and TanStack.",
        "Between Feb/2023 and Apr/2025 (FAPES and IEL): took part in calls with 5 companies and in building 5 projects, securing more than R$ 1.4 million in funding.",
        "Between Feb/2023 and Apr/2025: 2 offline-first mobile apps with Bluetooth devices and offline data sync (React Native, Expo, SQLite, TypeORM).",
        "Between Feb/2023 and Apr/2025: a micro-frontend to manage and share BPMN across systems and 2 PWAs with tables and dashboards whose state lives in the URL (React, TanStack Router, Query and Table, Vite).",
      ],
    },
    {
      title: "Specialization in Software and Solutions Architecture",
      place: "XP Educação",
      notes: [
        "Software project life cycle, software architecture and cloud-based solutions architecture.",
        "Final project: architectural design for recording data in hazardous areas.",
      ],
    },
    {
      title: "Software Developer",
      place: "FAPES (scholarship holder)",
      location: "Vitória, ES · hybrid",
      notes: [
        "Front end and mobile apps in a cross-functional team, in an agile environment, delivering on time and within budget (Azure).",
        "Gathering requirements and features with stakeholders.",
      ],
    },
    {
      title: "Bachelor's degree in Civil Engineering",
      place: "Faculdade do Centro Leste (UCL)",
      location: "Serra, ES",
      notes: ["Final project: comparative analysis of simple and composite beams under simple bending."],
    },
    {
      title: "Laboratory technician (internship)",
      place: "LABMATERIAIS",
      location: "Serra, ES",
      notes: ["Concrete compressive strength tests: on-site concreting, slump test, demoulding, storage of specimens and test certificates."],
    },
  ],
  practices: {
    summary: "Across about 20 of the team's repositories, with more than 1,600 commits and more than 140 merged pull requests, I work mainly on the front end and also on mobile and the back end.",
    resume: [
      { label: "Patterns and architecture", text: "Layered NestJS and TypeORM (use cases, DTOs, guards), domain exceptions, role-based access and company scoping, LGPD consent, pnpm monorepo and decisions recorded in ADRs." },
      { label: "Quality", text: "Jest, Playwright and test coverage; ESLint, Prettier, oxlint and type checks on every pull request; SonarQube." },
      { label: "Delivery flow", text: "develop, staging and main branches with pull requests and conventional commits; semantic-release; GitHub Actions; GitOps deploy (Docker and Kustomize) with manual promotion to production." },
    ],
    groups: [
      {
        title: "Front end",
        items: [
          "React and TypeScript with Vite, in dashboards, long forms and reports.",
          "TanStack Router with file-based routes and role-based authenticated areas; TanStack Query for server data and TanStack Table for tables.",
          "Forms with React Hook Form and Zod validation, sharing the contract with the API.",
          "UI with Tailwind, shadcn/ui and Radix; charts with Recharts; PDFs and spreadsheets generated in the browser.",
        ],
      },
      {
        title: "Mobile and integrations",
        items: [
          "React Native with Expo, a local database (SQLite with TypeORM and migrations) and sync for offline use.",
          "Reading sensors over Bluetooth Low Energy, handling Android permissions.",
          "Angular in a monitoring dashboard with a map.",
        ],
      },
      {
        title: "Back end and architecture",
        items: [
          "NestJS with layered TypeORM: use cases, services, DTOs, guards and presenters; domain exceptions handled by a global filter.",
          "Role-based access and company scoping, and versioned legal (LGPD) consent.",
          "pnpm monorepo, authentication with Better Auth and architecture decisions recorded in ADRs.",
        ],
      },
      {
        title: "Quality",
        items: [
          "Unit and integration tests with Jest and end-to-end tests with Playwright, with a coverage report.",
          "ESLint, Prettier and oxlint, type checks and build on every pull request; SonarQube in back-end analyses.",
        ],
      },
      {
        title: "Delivery flow",
        items: [
          "develop, staging and main branches, with pull requests and conventional commits (feat, fix, refactor, chore).",
          "Automatic version and changelog with semantic-release on every merge into staging.",
          "CI on GitHub Actions: lint, types, build, tests and database migrations before merging.",
          "GitOps deploy: versioned Docker image, tag updated in the infrastructure repository (Kustomize) and manual promotion from staging to production.",
          "Living documentation (docs and ADRs) and project rules for AI agents (AGENTS.md).",
        ],
      },
    ],
  },
  repos: {
    portfolio: "This site: the portfolio as an e-mail inbox, with posts, projects and résumé.",
    "dynamic-form": "A form component with several field types, validations and end-to-end typing.",
    "data-table": "A robust, customizable DataTable with filters, pagination and sorting.",
    "all-around-front": "A complete template for front-end applications.",
    games: "A collection of classic and modern web games, with TypeScript, shadcn/ui and motion.",
    "table-use-case": "A table managed by URL parameters.",
    "routing-use-case": "Routing and state management applied to a project.",
    "i18n-use-case": "Internationalization (i18n) applied to a project.",
    nest_boilerplate: "A Nest.js base with JWT and cookie login, roles (ADMIN and USER) and users.",
    "nextjs-trpc-prisma-nextauth-use-case": "A full-stack use case with Next.js, tRPC, Prisma and NextAuth.",
    "setup-front-project": "A ready front-end project setup, to start with the house in order.",
    "generator-mega-sena": "A Python tool that analyses Mega-Sena results and generates game combinations.",
  },
};

const zhCN: AboutText = {
  headline: "你好，我是 Leonardo",
  tagline: "软件开发工程师 · React、React Native 和 TypeScript",
  availableFor: "自由职业、合同制工作等",
  intro:
    "全栈软件工程师，专注于 React、React Native、TypeScript 和 NestJS。我在可扩展的 Web 与移动应用、离线优先架构、蓝牙（BLE）集成、企业仪表盘和高性能 PWA 方面有丰富经验。我参与过五家机构的项目，协助争取到超过 140 万雷亚尔的资金。我关注软件架构、整洁代码、用户体验，以及由业务驱动的技术方案。",
  focus: "前端与移动端，兼顾云架构",
  work:
    "我目前在做一个面向职业健康的 React Native 项目，通过蓝牙传感器采集数据并实时展示图表。我还参与开发了一套面向医疗健康行业企业的管理系统，用于分析员工的心理健康数据。",
  role: "中级软件开发工程师，任职于 SENAI 技术学院（运营效率方向）",
  city: "巴西圣埃斯皮里图州维多利亚",
  tools: ["路由、数据、列表", "端到端类型安全", "Web 与移动端（React Native、Expo）", "REST API", "本站 API，运行在边缘", "本站的部署与数据库"],
  languages: [
    { name: "葡萄牙语", level: "听、说、读、写都很好" },
    { name: "英语", level: "听和读很好；说和写尚可" },
    { name: "西班牙语", level: "听力尚可；说、读、写较少" },
  ],
  rdProjects: [
    { title: "生态高效创新：以可持续燃料驱动的车辆生产研究", summary: "一个模拟平台，综合地理、能源基础设施、区域交通和出行偏好，帮助判断最合适的车型。" },
    { title: "BPMN 流程管理系统与动态表单渲染器", summary: "用于管理 BPMN 流程的系统，以及根据收到的数据生成可视化表单的 Web 应用。" },
    { title: "个人防护装备（PPE）管理与监测系统", summary: "根据多传感器服装采集的数据监测现场安全风险，辅助职业安全与健康专业人员决策。" },
    { title: "预测性多传感器风险服装：无线多传感器设备", summary: "最多配备六个传感器的服装，当指标超出正常范围时提醒工人，并把数据发送到控制中心。" },
  ],
  timeline: [
    {
      title: "中级软件开发工程师",
      place: "SENAI 技术学院 – 运营效率",
      notes: [
        "在敏捷环境中交付战略性项目，使业务目标与技术实现保持一致。",
        "与相关方一起收集、细化和验证需求，把复杂的需求转化为实用、可扩展的方案。",
        "改进现有应用：可用性、性能和用户体验。",
        "技术：React.js、TypeScript、TanStack Query、NestJS、敏捷方法和软件架构。",
      ],
    },
    {
      title: "软件开发工程师",
      place: "IEL（Inova Talentos 计划）",
      location: "维多利亚，ES · 混合办公",
      notes: [
        "使用 React、React Native、TypeScript、Expo 和 TanStack 开发前端与移动应用。",
        "2023 年 2 月至 2025 年 4 月（FAPES 与 IEL）：参与了 5 家企业的申报，并开发了 5 个项目，争取到超过 140 万雷亚尔的资金。",
        "2023 年 2 月至 2025 年 4 月：开发了 2 个带蓝牙设备和离线数据同步的离线优先移动应用（React Native、Expo、SQLite、TypeORM）。",
        "2023 年 2 月至 2025 年 4 月：开发了用于跨系统管理和共享 BPMN 的微前端，以及 2 个状态保存在 URL 中、带表格和仪表盘的 PWA（React、TanStack Router、Query 和 Table、Vite）。",
      ],
    },
    {
      title: "软件与解决方案架构专业进修",
      place: "XP Educação",
      notes: [
        "软件项目生命周期、软件架构，以及基于云的解决方案架构。",
        "毕业项目：危险区域数据记录的架构设计。",
      ],
    },
    {
      title: "软件开发工程师",
      place: "FAPES（奖学金研究员）",
      location: "维多利亚，ES · 混合办公",
      notes: [
        "在跨职能团队的敏捷环境中开发前端与移动应用，按时并在预算内交付（Azure）。",
        "与相关方一起收集需求和功能。",
      ],
    },
    {
      title: "土木工程学士",
      place: "Faculdade do Centro Leste (UCL)",
      location: "塞拉，ES",
      notes: ["毕业项目：简支梁与组合梁在单纯弯曲下的对比分析。"],
    },
    {
      title: "实验室技术员（实习）",
      place: "LABMATERIAIS",
      location: "塞拉，ES",
      notes: ["混凝土抗压强度试验：现场浇筑、坍落度试验、脱模、试件保存和试验证书。"],
    },
  ],
  practices: {
    summary: "在团队约 20 个代码仓库中，累计超过 1,600 次提交和 140 多个已合并的拉取请求，我主要负责前端，同时也涉及移动端和后端。",
    resume: [
      { label: "模式与架构", text: "分层的 NestJS 和 TypeORM（用例、DTO、守卫）、领域异常、基于角色的访问与公司范围隔离、LGPD 同意管理、pnpm 单体仓库，以及记录在 ADR 中的决策。" },
      { label: "质量", text: "Jest、Playwright 和测试覆盖率；每个拉取请求都运行 ESLint、Prettier、oxlint 和类型检查；SonarQube。" },
      { label: "交付流程", text: "develop、staging 和 main 分支，配合拉取请求和约定式提交；semantic-release；GitHub Actions；通过 GitOps（Docker 和 Kustomize）部署，生产环境需手动晋升。" },
    ],
    groups: [
      {
        title: "前端",
        items: [
          "使用 React、TypeScript 和 Vite，开发仪表盘、长表单和报表。",
          "TanStack Router 的文件式路由和按角色划分的登录区域；用 TanStack Query 处理服务端数据，用 TanStack Table 处理表格。",
          "使用 React Hook Form 和 Zod 校验的表单，与 API 共用同一份契约。",
          "界面使用 Tailwind、shadcn/ui 和 Radix；图表使用 Recharts；在浏览器中生成 PDF 和电子表格。",
        ],
      },
      {
        title: "移动端与集成",
        items: [
          "使用 React Native 和 Expo，配合本地数据库（带迁移的 SQLite 与 TypeORM）和离线同步。",
          "通过低功耗蓝牙读取传感器数据，并处理 Android 权限。",
          "用 Angular 开发带地图的监控面板。",
        ],
      },
      {
        title: "后端与架构",
        items: [
          "分层的 NestJS 与 TypeORM：用例、服务、DTO、守卫和展示层；领域异常由全局过滤器统一处理。",
          "基于角色的访问与公司范围隔离，以及带版本的法律（LGPD）同意。",
          "pnpm 单体仓库、使用 Better Auth 的身份验证，以及记录在 ADR 中的架构决策。",
        ],
      },
      {
        title: "质量",
        items: [
          "使用 Jest 做单元和集成测试，使用 Playwright 做端到端测试，并输出覆盖率报告。",
          "每个拉取请求都运行 ESLint、Prettier 和 oxlint、类型检查与构建；后端分析使用 SonarQube。",
        ],
      },
      {
        title: "交付流程",
        items: [
          "develop、staging 和 main 分支，配合拉取请求和约定式提交（feat、fix、refactor、chore）。",
          "每次合并到 staging 时，由 semantic-release 自动生成版本号和更新日志。",
          "GitHub Actions 持续集成：合并前运行 lint、类型检查、构建、测试和数据库迁移。",
          "GitOps 部署：带版本的 Docker 镜像、在基础设施仓库（Kustomize）中更新标签，并手动将预发布环境晋升到生产环境。",
          "实时文档（docs 与 ADR）以及面向 AI 代理的项目规则（AGENTS.md）。",
        ],
      },
    ],
  },
  repos: {
    portfolio: "本站：以电子邮件收件箱形式呈现的作品集，包含文章、项目和简历。",
    "dynamic-form": "支持多种字段类型、校验和端到端类型的表单组件。",
    "data-table": "功能强大、可定制的数据表格，支持筛选、分页和排序。",
    "all-around-front": "完整的前端应用模板。",
    games: "使用 TypeScript、shadcn/ui 和动效开发的经典与现代网页游戏合集。",
    "table-use-case": "由 URL 参数管理的表格。",
    "routing-use-case": "在项目中应用路由与状态管理。",
    "i18n-use-case": "在项目中应用国际化（i18n）。",
    nest_boilerplate: "基于 Nest.js 的基础项目，含 JWT 与 Cookie 登录、角色（ADMIN 与 USER）和用户。",
    "nextjs-trpc-prisma-nextauth-use-case": "使用 Next.js、tRPC、Prisma 和 NextAuth 的全栈用例。",
    "setup-front-project": "现成的前端项目配置，让你从井井有条的起点开始。",
    "generator-mega-sena": "用 Python 编写的工具，分析 Mega-Sena 开奖结果并生成号码组合。",
  },
};

const TEXT: Record<Exclude<Locale, "pt-BR">, AboutText> = { "en-US": enUS, "zh-CN": zhCN };

/** `ABOUT` with its words in the given language; pt-BR is the original itself. */
export function aboutFor(locale: Locale): typeof ABOUT {
  if (locale === "pt-BR") {
    return ABOUT;
  }
  const text = TEXT[locale];
  return {
    ...ABOUT,
    headline: text.headline,
    tagline: text.tagline,
    availableFor: text.availableFor,
    intro: text.intro,
    focus: text.focus,
    work: text.work,
    role: text.role,
    city: text.city,
    tools: ABOUT.tools.map((tool, i) => ({ ...tool, note: text.tools[i] ?? tool.note })),
    languages: ABOUT.languages.map((language, i) => text.languages[i] ?? language),
    rdProjects: ABOUT.rdProjects.map((project, i) => ({ ...project, ...text.rdProjects[i] })),
    timeline: ABOUT.timeline.map((item, i) => ({ ...item, ...text.timeline[i] })),
    practices: { ...ABOUT.practices, ...text.practices },
    github: { ...ABOUT.github, repos: ABOUT.github.repos.map((repo) => ({ ...repo, about: text.repos[repo.name] ?? repo.about })) },
  };
}

/** The About facts in the current language (the original text, or its translation). */
export function useAbout(): typeof ABOUT {
  return aboutFor(useI18n().locale);
}

/** What the tests need to check: every list has as many entries as the original. */
export const ABOUT_TEXT_FOR_TESTS = TEXT;
