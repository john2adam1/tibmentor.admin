import { redirect } from 'next/navigation';

// Premium endi fan formasida (premium_price) boshqariladi.
export default function PremiumPage() {
  redirect('/admin/subjects');
}
