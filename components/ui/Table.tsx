'use client';

import React from 'react';

interface TableColumn<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
}

interface TableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
}

export function Table<T extends { id: string }>({ data, columns, onEdit, onDelete }: TableProps<T>) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
            {columns.map((column) => (
              <th key={column.key} className="px-4 py-3 text-left font-medium">
                {column.header}
              </th>
            ))}
            {(onEdit || onDelete) && (
              <th className="px-4 py-3 text-left font-medium">Actions</th>
            )}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length + (onEdit || onDelete ? 1 : 0)} className="px-4 py-10 text-center text-muted-foreground">
                No data available
              </td>
            </tr>
          ) : (
            data.map((item) => (
              <tr key={item.id} className="border-t transition-colors hover:bg-muted/40">
                {columns.map((column) => (
                  <td key={column.key} className="px-4 py-3">
                    {column.render ? column.render(item) : (() => {
                      const val = (item as any)[column.key];
                      if (typeof val === 'object' && val !== null && !React.isValidElement(val)) {
                        // Check if it's a date safely (simple check)
                        if (val instanceof Date) return val.toLocaleDateString();

                        console.error(`Table Error: Column "${column.key}" is trying to render an object without a render function. Value:`, val);
                        return typeof val === 'object' ? JSON.stringify(val) : String(val);
                      }
                      return val;
                    })()}
                  </td>
                ))}
                {(onEdit || onDelete) && (
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      {onEdit && (
                        <button
                          onClick={() => onEdit(item)}
                          className="px-3 py-1 text-xs font-medium bg-primary/15 text-primary rounded-md hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          Edit
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(item)}
                          className="px-3 py-1 text-xs font-medium bg-red-500/15 text-red-500 rounded-md hover:bg-red-500 hover:text-white transition-colors"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

