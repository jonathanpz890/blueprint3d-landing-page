import React, { useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export const Privacy: React.FC = () => {
  const { direction, language } = useLanguage();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="relative overflow-hidden pb-20 pt-8" style={{ direction }}>
      <div className="container mx-auto px-6 max-w-4xl pt-10">
        <h1 className="text-3xl md:text-4xl font-heading mb-6">
          {language === 'he' ? 'מדיניות פרטיות' : 'Privacy Policy'}
        </h1>
        <div className="prose prose-slate max-w-none text-sm space-y-6" style={{ color: 'var(--text-secondary)' }}>
          {language === 'he' ? (
            <>
              <p>ב-BluePrint 3D Studios, אנו לוקחים את הפרטיות שלך ברצינות. מסמך זה מפרט כיצד אנו אוספים, משתמשים ומגנים על המידע האישי שלך.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">1. איסוף מידע</h2>
              <p>אנו אוספים את המידע שאתה מספק לנו ישירות בעת ביצוע הזמנה, פנייה לשירות הלקוחות, או העלאת קבצים לאתר שלנו. מידע זה עשוי לכלול את שמך, כתובת האימייל שלך, כתובת למשלוח, ומספר הטלפון.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">2. אבטחת קבצים (המודלים שלך)</h2>
              <p>מודלים (קובצי STL, OBJ, וכו') המועלים לאתר שלנו משמשים אך ורק לצורך מתן הצעת מחיר וביצוע ההדפסה. איננו משתפים, מוכרים, או מפרסמים את המודלים הפרטיים שלך ללא אישורך המפורש. הקבצים נשמרים בשרתים מאובטחים ונמחקים אוטומטית זמן קצר לאחר השלמת ההזמנה או כעבור 30 יום.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">3. שימוש במידע</h2>
              <p>אנו משתמשים במידע שלך כדי לעבד הזמנות, לספק תמיכת לקוחות, ולשפר את השירותים שלנו. איננו מעבירים את המידע האישי שלך לצדדים שלישיים, למעט חברות שילוח וספקי שירותי סליקה, הנדרשים לצורך השלמת ההזמנה.</p>
            </>
          ) : (
            <>
              <p>At BluePrint 3D Studios, we take your privacy seriously. This document outlines how we collect, use, and protect your personal information.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">1. Information Collection</h2>
              <p>We collect information that you directly provide to us when you place an order, contact customer support, or upload files to our website. This information may include your name, email address, shipping address, and phone number.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">2. File Security (Your 3D Models)</h2>
              <p>3D models (STL, OBJ files, etc.) uploaded to our site are used exclusively for quoting and printing purposes. We never share, sell, or publish your private models without your explicit consent. Files are stored on secure servers and are automatically purged shortly after order completion or within 30 days.</p>
              
              <h2 className="text-xl font-bold mt-8 mb-4 text-slate-800">3. Use of Information</h2>
              <p>We use your information to process orders, provide customer support, and improve our services. We do not sell or rent your personal information to third parties. We only share necessary details with trusted partners (such as shipping carriers and payment processors) strictly to fulfill your order.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
