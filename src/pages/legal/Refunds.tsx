import React, { useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export const Refunds: React.FC = () => {
  const { direction, language } = useLanguage();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="relative overflow-hidden pb-20 pt-8" style={{ direction }}>
      <div className="container mx-auto px-6 max-w-4xl pt-10">
        <h1 className="text-3xl md:text-4xl font-heading mb-6">
          {language === 'he' ? 'מדיניות החזרים וביטולים' : 'Refund & Return Policy'}
        </h1>
        <div className="prose prose-slate max-w-none text-sm space-y-6" style={{ color: 'var(--text-secondary)' }}>
          {language === 'he' ? (
            <>
              <p>תודה שבחרת ב-BluePrint 3D Studios לשירותי ההדפסה שלך. אנו מעוניינים שתהיה מרוצה לחלוטין מההזמנה שלך.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">1. מוצרים בהתאמה אישית</h2>
              <p>מכיוון ששירותי ההדפסה בתלת-מימד שלנו מייצרים פריטים המיוצרים במיוחד לפי המודל, הצבע, וההגדרות שבחרת, <strong>איננו יכולים לקבל החזרות או לספק החזרים כספיים על שינוי דעה או טעות בקובץ המקורי שהועלה</strong>.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">2. ביטול הזמנה</h2>
              <p>אם ברצונך לבטל הזמנה, עליך לפנות אלינו בהקדם האפשרי. אם עבודת ההדפסה טרם החלה, נזכה אותך במלוא הסכום. אם ההדפסה כבר החלה או הסתיימה, לא יתאפשר ביטול או החזר כספי.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">3. פגמים בייצור וכישלונות הדפסה</h2>
              <p>אם קיבלת פריט פגום משמעותית עקב תקלה בתהליך ההדפסה מצידנו, אנא צור איתנו קשר תוך 7 ימים ממועד קבלת המשלוח בצירוף תמונות של הפריט. אנו נבחן את המקרה ונציע הדפסה מחדש או החזר כספי יחסי/מלא לפי הצורך. שים לב כי קווי שכבות וחספוס קל הם תוצר לוואי תקין של טכנולוגיית FDM ואינם נחשבים לפגמים.</p>
            </>
          ) : (
            <>
              <p>Thank you for choosing BluePrint 3D Studios for your manufacturing needs. We want you to be completely satisfied with your order.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">1. Custom Manufactured Goods</h2>
              <p>Because our 3D printing services produce items custom-made specifically to your uploaded model, selected color, and material settings, <strong>we cannot accept returns or offer refunds for "change of mind" or errors within the original file provided by the user</strong>.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">2. Order Cancellation</h2>
              <p>If you need to cancel an order, please contact us immediately. If the print job has not yet started, we will issue a full refund. If the manufacturing process has already begun or completed, we cannot offer a cancellation or refund.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">3. Manufacturing Defects</h2>
              <p>If you receive an item with significant structural defects caused by a failure in our printing process, please contact us within 7 days of receiving your package and include photos of the issue. We will review the case and offer a reprint or a partial/full refund as appropriate. Please note that visible layer lines and minor surface roughness are normal byproducts of FDM 3D printing and do not constitute a defect.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
