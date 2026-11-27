const nf = new Intl.NumberFormat('es-AR')
const nf1 = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })

export const formatInt = (n: number): string => nf.format(n)
export const formatDecimal = (n: number): string => nf1.format(n)
