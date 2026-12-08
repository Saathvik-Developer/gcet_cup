import './globals.css';import './branding.css';import type {Metadata} from 'next';
export const metadata:Metadata={title:'GCET CUP 2027 | United in Sports',description:'Official GCET CUP 2027 Cricket and Football registration portal — Geethanjali College of Engineering and Technology'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
