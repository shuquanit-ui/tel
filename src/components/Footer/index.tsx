import { DefaultFooter } from '@ant-design/pro-components';
import { useModel } from '@umijs/max';
import React from 'react';

const Footer: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const { systemConfig } = initialState || {};
  const currentYear = new Date().getFullYear();

  return (
    <DefaultFooter
      style={{
        background: 'none',
      }}
      copyright={`${currentYear} ${systemConfig?.title || '结算系统'}`}
      links={[
        {
          key: 'icp',
          title: systemConfig?.icp || '备案号未配置',
          href: 'https://beian.miit.gov.cn/',
          blankTarget: true,
        },
      ]}
    />
  );
};

export default Footer;
