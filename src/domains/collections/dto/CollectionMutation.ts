// Lo que necesitan los componentes de una mutación de colecciones. Las de la
// biblioteca y las de la lista de deseos son distintas y ambas encajan aquí.
export type CollectionMutation<Argument> = readonly [
  (argument: Argument) => Promise<object>,
  { isLoading: boolean; error?: unknown; reset: () => void },
];
