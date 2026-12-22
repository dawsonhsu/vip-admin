'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from 'antd';

// ProTable and the local demo session both depend on browser state.
const BranchAdmin = dynamic(() => import('@/components/BranchAdmin'), {
  ssr: false,
  loading: () => <Skeleton active paragraph={{ rows: 6 }} />,
});

export default function StaffPage() {
  return <BranchAdmin view="staff" />;
}
