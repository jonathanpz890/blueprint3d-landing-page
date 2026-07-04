import React, { useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export const Terms: React.FC = () => {
  const { direction, language } = useLanguage();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="relative overflow-hidden pb-20 pt-8" style={{ direction }}>
      <div className="container mx-auto px-6 max-w-4xl pt-10">
        <h1 className="text-3xl md:text-4xl font-heading mb-6">
          {language === 'he' ? 'תנאי שימוש' : 'Terms of Service'}
        </h1>
        <div className="prose prose-slate max-w-none text-sm space-y-6" style={{ color: 'var(--text-secondary)' }}>
          {language === 'he' ? (
            <>
              <p>ברוכים הבאים ל-BluePrint 3D Studios. על ידי שימוש באתר ובשירותים שלנו, אתה מסכים לתנאים הבאים. אנא קרא אותם בעיון.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">1. שירותים</h2>
              <p>BluePrint 3D Studios מספקת שירותי הדפסה בתלת-מימד לפי דרישה עבור מודלים שסופקו על ידי הלקוח, או מודלים קוד פתוח (כגון מ-Thingiverse). איננו מוכרים מודלים בתלת-מימד; התשלום הוא אך ורק עבור זמן המכונה, החומרים ושירות הייצור.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">2. זכויות יוצרים וקניין רוחני</h2>
              <p>על ידי העלאת קבצים לאתר שלנו, אתה מצהיר כי יש לך את הזכות וההרשאה החוקית להדפיס אותם. אנו שומרים לעצמנו את הזכות לסרב להדפיס פריטים המפרים זכויות יוצרים של צד שלישי (למשל, לוגואים מסחריים, דמויות מסחריות) או כלי נשק.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">3. תוכן מאגר תלת-מימד (Thingiverse)</h2>
              <p>המודלים המוצגים דרך הקישור שלנו ל-Thingiverse נועדו לנוחות הלקוח. מודלים אלו מסופקים תחת רישיונות Creative Commons מקוריים, ואנו מסננים באופן אקטיבי מודלים בעלי רישיון לשימוש לא-מסחרי (Non-Commercial). עם זאת, באחריותך לוודא את הרישיון טרם ההזמנה.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">4. מגבלות אחריות</h2>
              <p>אנו משתדלים לספק הדפסות באיכות הגבוהה ביותר. עם זאת, הדפסת תלת-מימד עלולה לכלול פגמים אסתטיים קלים כגון קווי שכבות (Layer lines) האופייניים לטכנולוגיית ה-FDM. איננו אחראים לנזק שייגרם כתוצאה משימוש במוצרים המודפסים.</p>
            </>
          ) : (
            <>
              <p>Welcome to BluePrint 3D Studios. By using our website and services, you agree to the following terms. Please read them carefully.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">1. Services Provided</h2>
              <p>BluePrint 3D Studios provides on-demand 3D printing manufacturing services for customer-provided models or open-source models (e.g., from Thingiverse). We do not sell 3D models; payment is strictly for the machine time, materials, and manufacturing service.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">2. Intellectual Property and Copyrights</h2>
              <p>By uploading files to our platform, you represent that you have the legal right and permission to manufacture them. We reserve the right to refuse to print items that clearly infringe on third-party copyrights (e.g., trademarked logos, commercial characters) or weapons.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">3. Third-Party Repository Content (Thingiverse)</h2>
              <p>Models displayed through our API connection to Thingiverse are provided for user convenience. These models are subject to their original Creative Commons licenses. We actively filter out Non-Commercial (NC) licenses. However, it is your responsibility to verify the appropriate license before ordering.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">4. Limitation of Liability</h2>
              <p>We strive to provide the highest quality prints. However, 3D printing is a manufacturing process that inherently produces minor aesthetic imperfections such as layer lines (FDM technology). We are not liable for any damages or injuries resulting from the use of the printed items.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
