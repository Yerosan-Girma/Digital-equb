import * as React from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MoreHorizontalIcon } from
"lucide-react";

import { cn } from "./utils";
import { buttonVariants } from "./button";
import { useI18n } from "../../providers/I18nProvider";

function Pagination({ className, ...props }) {
  const { t } = useI18n();
  return (
    <nav
      role="navigation"
      aria-label={t("common.pagination")}
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props} />);


}

function PaginationContent({
  className,
  ...props
}) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex flex-row items-center gap-1", className)}
      {...props} />);


}

function PaginationItem({ ...props }) {
  return <li data-slot="pagination-item" {...props} />;
}






function PaginationLink({
  className,
  isActive,
  size = "icon",
  ...props
}) {
  return (
    <a
      aria-current={isActive ? "page" : undefined}
      data-slot="pagination-link"
      data-active={isActive}
      className={cn(
        buttonVariants({
          variant: isActive ? "outline" : "ghost",
          size
        }),
        className
      )}
      {...props} />);


}

function PaginationPrevious({
  className,
  ...props
}) {
  const { t } = useI18n();
  return (
    <PaginationLink
      aria-label={t("common.previousPage")}
      size="default"
      className={cn("gap-1 px-2.5 sm:pl-2.5", className)}
      {...props}>
      
      <ChevronLeftIcon />
      <span className="hidden sm:block">{t("common.previous")}</span>
    </PaginationLink>);

}

function PaginationNext({
  className,
  ...props
}) {
  const { t } = useI18n();
  return (
    <PaginationLink
      aria-label={t("common.nextPage")}
      size="default"
      className={cn("gap-1 px-2.5 sm:pr-2.5", className)}
      {...props}>
      
      <span className="hidden sm:block">{t("common.next")}</span>
      <ChevronRightIcon />
    </PaginationLink>);

}

function PaginationEllipsis({
  className,
  ...props
}) {
  const { t } = useI18n();
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn("flex size-9 items-center justify-center", className)}
      {...props}>
      
      <MoreHorizontalIcon className="size-4" />
      <span className="sr-only">{t("common.morePages")}</span>
    </span>);

}

export {
  Pagination,
  PaginationContent,
  PaginationLink,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis };
