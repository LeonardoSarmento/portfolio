import { LinkOptions } from '@tanstack/react-router';

export type NavigationMenuOptionsType = { title: string; to: LinkOptions['to']; description: string };

export const ANALYSISOPTIONS: NavigationMenuOptionsType[] = [
  { title: 'Página Inicial', description: 'Descrição da página de ínicio.', to: '/' },
  { title: 'Dashboard', description: 'Analise os dados e simule um estudo econômico.', to: '/analysis/dashboard' },
  { title: 'Simulação', description: 'Analise os dados e simule um estudo.', to: '/analysis/simulation' },
];

export const LISTOPTIONS: NavigationMenuOptionsType[] = [
  {
    title: 'Demandantes',
    description: 'Acesse a listagem de demandantes cadastrados na plataforma.',
    to: '/list/applicants',
  },
  { title: 'Relatórios', description: 'Listagem de relatórios gerados a partir de análises.', to: '/list/reports' },
  { title: 'Simulações', description: 'Listagem de todas simulações cadastradas.', to: '/list/simulations' },
  { title: 'Usuários', description: 'Listagem dos usuários na plataforma.', to: '/list/users' },
  { title: 'Veículos', description: 'Encontre todos os veículos cadastros.', to: '/list/vehicles' },
];

export const CREATEOPTIONS: NavigationMenuOptionsType[] = [
  { title: 'Demandante', description: 'Cadastre um demandante na plataforma.', to: '/create/applicant' },
  { title: 'Simulação', description: 'Cadastre uma nova simulação com arquivos do AMESim.', to: '/create/simulation' },
  { title: 'Usuário', description: 'Adicione um novo usuário a plataforma.', to: '/create/user' },
  { title: 'Veículo', description: 'Cadastre um veículo novo.', to: '/create/vehicle' },
];

export const MANAGEMENTOPTIONS: NavigationMenuOptionsType[] = [
  {
    title: 'Veículos AMESim',
    description: 'Configurações dos veículos utilizados para simulações no AMESim.',
    to: '/management/preset',
  },
  {
    title: 'Combustíveis',
    description: 'Gerencie os valores utilizados para cada tipo de combustível.',
    to: '/management/fuels',
  },
  {
    title: 'Calculadora de CO2eq',
    description: 'Configure os parâmetros utilizados na calculadora de CO2eq.',
    to: '/management/co2eq',
  },
];

export const SHEETNAVIGATIONOPTIONS: { title: string; options: NavigationMenuOptionsType[] }[] = [
  {
    title: 'Análise',
    options: ANALYSISOPTIONS,
  },
  {
    title: 'Listagem',
    options: LISTOPTIONS,
  },
  {
    title: 'Cadastro',
    options: CREATEOPTIONS,
  },
  {
    title: 'Gerenciamento',
    options: MANAGEMENTOPTIONS,
  },
];
