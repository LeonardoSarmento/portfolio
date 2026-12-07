import * as React from 'react';
import { cn } from '@lib/utils';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@components/ui/navigation-menu';
import { Link, LinkOptions, useLocation } from '@tanstack/react-router';
import { ModeToggle } from './Mode-toggle';
import { UserToggle } from './UserToggle';
import { MENUCONTENT } from '@constants/menu-navigation-content';
import { SelectLanguage } from './SelectLanguage';
import { ResumeDialog } from './ResumeDialog';
import { H3 } from './typography/h3';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from './ui/sheet';
import { SquareMenu } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { useIsMobile } from '@services/hooks/use-mobile';
import { useAdujustableHeight } from '@services/hooks/useAdjustableHeight';
import { NavigationMenuOptionsType } from '@constants/navigation';

// export function NavigationMenuGroup() {
//   const menuContent = MENUCONTENT();
//   return (
//     <div className="m-5 flex flex-col-reverse items-center justify-center gap-4 md:flex-row md:justify-end">
//       <NavigationMenu className="text-center md:mx-16">
//         <NavigationMenuList className="flex max-sm:flex-wrap justify-center max-sm:gap-y-3">
//           <NavigationMenuItem>
//             <NavigationMenuTrigger className="xs:px-8 px-2">{menuContent.about.title}</NavigationMenuTrigger>
//             <NavigationMenuContent>
//               <ul className="grid gap-3 p-4 md:w-[400px] lg:w-[500px] lg:grid-cols-[.75fr_1fr]">
//                 <li className="row-span-3">
//                   <NavigationMenuLink asChild>
//                     <Link
//                       className="flex h-full w-full select-none flex-col justify-end rounded-md bg-gradient-to-b from-muted/50 to-muted p-6 no-underline outline-none focus:shadow-md"
//                       to={menuContent.about.path.to}
//                     >
//                       <img
//                         className="h-full w-full rounded-md"
//                         src={menuContent.about.image.src}
//                         alt={menuContent.about.image.alt}
//                       />
//                       <div className="mb-2 mt-4 text-lg font-medium">{menuContent.about.subtitle}</div>
//                       <p className="text-xs leading-tight text-muted-foreground">{menuContent.about.description}</p>
//                     </Link>
//                   </NavigationMenuLink>
//                 </li>
//                 {menuContent.options
//                   .filter((opt) => opt.to !== '/contact')
//                   .map((option) => (
//                     <ListItem key={option.title} {...option} />
//                   ))}
//               </ul>
//             </NavigationMenuContent>
//           </NavigationMenuItem>
//           <NavigationMenuItem>
//             <NavigationMenuTrigger className="xs:px-8 px-4">{menuContent.posts.title}</NavigationMenuTrigger>
//             <NavigationMenuContent>
//               <ul className="grid gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
//                 {menuContent.posts.contents
//                   .filter((_, index) => index <= 5)
//                   .reverse()
//                   .map((component, index) => (
//                     <ListItem
//                       key={`ListItem-${index}-${component.id}`}
//                       title={component.title}
//                       to={menuContent.posts.path.to}
//                       params={{ postId: component.id }}
//                       children={component.description}
//                     />
//                   ))}
//                 {menuContent.posts.items.map((option) => (
//                   <ListItem key={option.title} {...option} />
//                 ))}
//               </ul>
//             </NavigationMenuContent>
//           </NavigationMenuItem>
//           <NavigationMenuItem>
//             <NavigationMenuTrigger className="xs:px-8 px-4">{menuContent.interactives.title}</NavigationMenuTrigger>
//             <NavigationMenuContent>
//               <ul className="grid gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
//                 {menuContent.interactives.items.map((option) => (
//                   <ListItem key={option.title} {...option} />
//                 ))}
//               </ul>
//             </NavigationMenuContent>
//           </NavigationMenuItem>
//           <NavigationMenuItem>
//             <ListItem
//               {...menuContent.options.filter((opt) => opt.to === '/contact')[0]}
//               className="data-[state=open]:bg-accent/50' xs:px-8 inline-flex h-9 w-max items-center justify-center rounded-md bg-background px-4 py-2 text-xs font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50 data-[active]:bg-accent/50"
//             />
//           </NavigationMenuItem>
//         </NavigationMenuList>
//       </NavigationMenu>
//       <div className="flex min-w-full justify-evenly md:w-[220px] gap-x-1 md:min-w-fit md:justify-between">
//         <ResumeDialog />
//         <UserToggle />
//         <SelectLanguage />
//         <ModeToggle />
//       </div>
//     </div>
//   );
// }

// export type ListItemType = {
//   className?: string;
//   title: string;
//   children?: React.ReactNode;
//   icon?: JSX.Element;
// } & LinkOptions;
// const ListItem = ({ className, title, children, icon, ...props }: ListItemType) => {
//   return (
//     <NavigationMenuLink asChild>
//       <Link
//         className={cn(
//           'block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground',
//           className,
//         )}
//         {...props}
//       >
//         <div className="flex justify-center items-center">
//           <div className="text-xs font-medium leading-none">{title}</div>
//           <div className="ml-2">{icon}</div>
//         </div>
//         <p className="line-clamp-2 text-xs leading-snug text-muted-foreground">{children}</p>
//       </Link>
//     </NavigationMenuLink>
//   );
// };
// ListItem.displayName = 'ListItem';

export function NavigationMenuGroup() {
  return (
    <div className="bg-brand flex items-center justify-evenly gap-1 rounded-lg p-2 md:flex-row md:justify-between md:px-5">
      <NavigationMenuComponent />
      <H3 className="text-2xl uppercase text-white transition-all duration-300 first:mt-0 hover:scale-110 max-md:text-3xl md:order-first">
        <Link to="/" activeOptions={{ exact: true }} activeProps={{ className: 'font-bold' }}>
          LEO
        </Link>
      </H3>
    </div>
  );
}
function NavigationMenuComponent() {
  const mobile = useIsMobile();
  const viewportHeight = useAdujustableHeight();
  const [open, setOpen] = React.useState(false);

  return mobile ? (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger>
        <SquareMenu className="size-7 rounded-full bg-white p-1.5" />
      </SheetTrigger>
      <SheetContent className="w-[350px] px-3" side="left">
        <SheetHeader>
          <SheetTitle className="flex scroll-m-20 justify-center text-4xl font-bold uppercase tracking-tight lg:text-5xl">
            <Link
              to="/"
              activeOptions={{ exact: true }}
              activeProps={{ className: 'font-extrabold' }}
              onClick={() => setOpen(false)}
            >
              Aliança
            </Link>
          </SheetTitle>
          <div className="flex min-w-full justify-evenly gap-x-1 md:w-[220px] md:min-w-fit md:justify-between">
            <ResumeDialog />
            <UserToggle />
            <SelectLanguage />
            <ModeToggle />
          </div>
          <SheetDescription>Navegue por toda a plataforma</SheetDescription>
          <ScrollArea className="px-4" style={{ height: viewportHeight - 100 }}>
            <Accordion type="multiple" className="w-full">
              {SHEETNAVIGATIONOPTIONS.map((content) => (
                <AccordionContentOptions key={content.title} {...content} setOpen={setOpen} />
              ))}
            </Accordion>
          </ScrollArea>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  ) : (
    <NavigationMenu className="flex text-center">
      <NavigationMenuList className="flex-wrap gap-4">
        <MenuItem label="Análise" options={ANALYSISOPTIONS} to="/analysis" />
        <MenuItem label="Listagem" options={LISTOPTIONS} to="/list" />
        <MenuItem label="Gerenciamento" options={MANAGEMENTOPTIONS} to="/management" />
      </NavigationMenuList>
      <div className="flex min-w-full justify-evenly gap-x-1 md:w-[220px] md:min-w-fit md:justify-between">
        <ResumeDialog />
        <UserToggle />
        <SelectLanguage />
        <ModeToggle />
      </div>
    </NavigationMenu>
  );
}
function IsActivePath(to: LinkOptions['to']) {
  const { pathname } = useLocation();
  return pathname?.startsWith(`${import.meta.env.BASE_URL}${to}`) ? 'font-extrabold text-white' : 'font-medium';
}

export type ListItemType = {
  className?: string;
  title: string;
  children?: React.ReactNode;
  icon?: JSX.Element;
} & LinkOptions;
export const ListItem = ({ className, title, children, ...props }: ListItemType) => (
  <NavigationMenuLink asChild>
    <Link
      className={cn(
        'block select-none justify-start space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent',
        className,
      )}
      activeOptions={{ exact: true }}
      activeProps={{ className: 'bg-accent' }}
      {...props}
    >
      {({ isActive }) => (
        <div className="flex flex-col justify-start">
          <div className={cn('text-xs leading-none', isActive ? 'font-bold' : 'font-medium')}>{title}</div>
          <p className="line-clamp-2 text-xs leading-snug text-muted-foreground">{children}</p>
        </div>
      )}
    </Link>
  </NavigationMenuLink>
);
export type SheetLinkType = {
  className?: string;
  title: string;
  description?: string;
  setOpen: (value: React.SetStateAction<boolean>) => void;
} & LinkOptions;
export const SheetLinkItem = ({ className, title, setOpen, description, ...props }: SheetLinkType) => (
  <Link
    className={cn(
      'block select-none justify-start space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent',
      className,
    )}
    activeOptions={{ exact: true }}
    activeProps={{ className: 'bg-accent' }}
    onClick={() => setOpen(false)}
    {...props}
  >
    {({ isActive }) => (
      <div className="flex flex-col justify-start">
        <div className={cn('text-xs leading-none', isActive ? 'font-bold' : 'font-medium')}>{title}</div>
        <p className="line-clamp-2 text-xs leading-snug text-muted-foreground">{description}</p>
      </div>
    )}
  </Link>
);
const MenuItem = ({
  label,
  options,
  to,
}: {
  label: string;
  options: NavigationMenuOptionsType[];
  to: LinkOptions['to'];
}) => (
  <NavigationMenuItem>
    <NavigationMenuTrigger
      className={cn(
        'bg-brand hover:bg-brand focus:bg-brand data-[active]:bg-brandSecondary-foreground data-[state=open]:bg-brandSecondary-foreground uppercase text-white hover:text-white focus:text-white',
        IsActivePath(to),
      )}
    >
      {label}
    </NavigationMenuTrigger>
    <NavigationMenuContent>
      <ul className="grid gap-3 p-4 md:w-[400px] lg:w-[500px] lg:grid-cols-[.75fr_1fr]">
        {options.map((option) => (
          <ListItem key={option.title} to={option.to} title={option.title} children={option.description} />
        ))}
      </ul>
    </NavigationMenuContent>
  </NavigationMenuItem>
);
function AccordionContentOptions({
  title,
  options,
  setOpen,
}: {
  title: string;
  options: NavigationMenuOptionsType[];
  setOpen: (value: React.SetStateAction<boolean>) => void;
}) {
  return (
    <AccordionItem value={title}>
      <AccordionTrigger>{title}</AccordionTrigger>
      <AccordionContent>
        {options.map((option) => (
          <SheetLinkItem key={option.to} setOpen={setOpen} {...option} />
        ))}
      </AccordionContent>
    </AccordionItem>
  );
}
