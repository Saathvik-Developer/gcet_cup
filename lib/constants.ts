export const SPORTS = {
  CRICKET:{name:'Cricket',fee:6000,winner:50000,runner:30000,dates:'9–12 January 2027',deadline:'2027-01-07T23:59:59+05:30',color:'#ff631e'},
  FOOTBALL:{name:'Football',fee:2500,winner:20000,runner:15000,dates:'11–12 January 2027',deadline:'2027-01-09T23:59:59+05:30',color:'#37a4c5'},
} as const;
export type SportKey=keyof typeof SPORTS;
export const publicBase=()=>process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/,'') || 'http://localhost:3000';
