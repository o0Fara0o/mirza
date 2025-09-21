/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { cn } from "../../lib/utils";
import React, { useRef } from "react";
import {
  motion,
} from "framer-motion";
// FIX: Import the 'PanInfo' type from 'framer-motion' to fix a type error.
import type { PanInfo } from "framer-motion";
 
// FIX: Update DraggableCardBody to accept and forward additional props to the underlying framer-motion component. This resolves errors where animation props (initial, animate) and event handlers (onDoubleClick) were being passed but not defined in the component's props interface.
export const DraggableCardBody = ({
  className,
  children,
  dragConstraintsRef,
  onDrag,
  onDragStart,
  onDragEnd,
  style,
  ...rest
}: {
  className?: string;
  children?: React.ReactNode;
  dragConstraintsRef?: React.RefObject<HTMLElement>;
  onDrag?: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
  onDragStart?: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
  onDragEnd?: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
  style?: React.CSSProperties & { x?: number, y?: number, rotate?: number };
  [key: string]: any;
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
 
  return (
    <motion.div
      ref={cardRef}
      drag
      dragConstraints={dragConstraintsRef}
      dragMomentum={false}
      onDrag={onDrag}
      onDragStart={(event, info) => {
        document.body.style.cursor = "grabbing";
        onDragStart?.(event, info);
      }}
      onDragEnd={(event, info) => {
        document.body.style.cursor = "default";
        onDragEnd?.(event, info);
      }}
      style={style}
      whileTap={{ scale: 1.05, cursor: 'grabbing' }}
      className={cn(
        "absolute [transform-style:preserve-3d]",
        className,
      )}
      {...rest}
    >
      {children}
    </motion.div>
  );
};
 
export const DraggableCardContainer = ({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) => {
  return (
    <div className={cn("[perspective:1000px]", className)}>{children}</div>
  );
};
