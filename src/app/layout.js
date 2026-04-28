import './globals.css';

export const metadata = {
  title: 'Anvaya Home — Dealer Portal',
  description: 'Exclusive dealer ordering portal for Anvaya Home furniture',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
