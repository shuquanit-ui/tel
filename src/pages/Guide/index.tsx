import {
  AlertOutlined,
  BookOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DatabaseOutlined,
  FileSearchOutlined,
  FormOutlined,
  OrderedListOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { Anchor, Card, Col, Collapse, Input, List, Row, Space, Tag, Typography } from 'antd';
import React, { useMemo, useState } from 'react';

const { Paragraph, Text, Title } = Typography;
const { Search } = Input;

const roleCards = [
  {
    key: 'admin',
    title: '管理员',
    icon: <SafetyCertificateOutlined />,
    color: '#1677ff',
    points: ['维护组织、模板、角色权限', '每月上传在网名单', '审核二充、处理月结与归档', '查看审计记录与异常情况'],
  },
  {
    key: 'lv1',
    title: '一级代理',
    icon: <TeamOutlined />,
    color: '#13a8a8',
    points: ['查看本部门台账与结算数据', '录入本部门卡片', '跟进下级代理和业务员数据'],
  },
  {
    key: 'lv2',
    title: '二级代理',
    icon: <BookOutlined />,
    color: '#722ed1',
    points: ['录卡、查台账、查自己的结算', '发起二充申请', '跟进自己团队业务员数据'],
  },
  {
    key: 'lv3',
    title: '业务员',
    icon: <FormOutlined />,
    color: '#d46b08',
    points: ['录入卡片', '查看自己名下数据', '提交与修改二充申请'],
  },
];

const articleSections = [
  {
    key: 'quick-start',
    title: '快速开始',
    icon: <ClockCircleOutlined />,
    description: '第一次使用时，先按顺序把组织、规则、录卡、月结这条链路走通。',
    articles: [
      {
        title: '新系统第一次怎么开用',
        content: [
          '先建立人员关系：一级、二级、三级之间的上下级必须完整，后面录卡和统计都会依赖这个关系。',
          '再配置结算模板：普通卡可用默认模板，特殊卡种再做单独模板并绑定到部门或个人。',
          '最后做一轮试录：录 1 张卡、上传 1 次名单、看 1 次账单，先确认整条链路能跑通。',
        ],
      },
      {
        title: '建议的日常顺序',
        content: [
          '平时新增业务先录卡，再在台账确认归属、业务员、模板和结算周期是否正确。',
          '每月先上传上一个使用月份的在网名单，再查看月结页面与账单页面。',
          '金额确认无误后再做结算，二充则单独审核，不要混在月结里一起判断。',
        ],
      },
    ],
  },
  {
    key: 'business-flow',
    title: '业务流程',
    icon: <CheckCircleOutlined />,
    description: '把最常用的几条业务动作拆开说明，避免操作顺序搞反。',
    articles: [
      {
        title: '录卡流程',
        content: [
          '录卡时最重要的是办卡人、办理日期、卡号、身份证号、联系电话、业务员这些信息要填对。',
          '一旦提交，系统会根据办卡人自动带出归属关系，并立即生成这张卡后续的结算计划。',
          '如果模板、归属或业务员填错，后面台账、账单、二充都会跟着错。',
        ],
      },
      {
        title: '月结流程',
        content: [
          '月结上传的不是“本月状态”，而是“上一个使用月份”的在网情况。',
          '系统会先判断那个月份是否合格，再根据卡片自己的周期规则，决定本月应不应该发钱。',
          '所以名单数量和账单数量不一定一样，这是正常现象。',
        ],
      },
      {
        title: '二充流程',
        content: [
          '二充只针对符合规则的卡片，提交时要确认业务员信息和申请备注。',
          '如果被退回，需要按退回原因修改后再重新提交。',
          '通过后的金额会按批准月份进入支出统计，不会直接混进录卡流程里。',
        ],
      },
    ],
  },
  {
    key: 'rules',
    title: '规则说明',
    icon: <SettingOutlined />,
    description: '把容易混淆的概念收在一起，减少“看起来像 bug，其实是规则口径不同”。',
    articles: [
      {
        title: '三个最容易混淆的月份',
        content: [
          '使用月份：用户实际在使用卡的月份。',
          '回传月份：管理员上传这个使用月份状态的时间。',
          '结算账期：满足条件后，真正发钱的月份。',
        ],
      },
      {
        title: '停机、恢复、部分完成怎么理解',
        content: [
          '停机并不代表整张卡永久终止，通常只是跳过当月不合格的那一期。',
          '如果后续恢复在网，后面的周期仍可能继续走完。',
          '所以台账里出现“部分完成”是正常业务状态，不一定是错误。',
        ],
      },
      {
        title: '为什么同一张卡在不同页面口径不一样',
        content: [
          '台账看的是整张卡的总体状态。',
          '月结和账单看的是“这个月份该不该发、发哪一期”。',
          '上传名单看的是在网回传结果，不是最终金额结果。',
        ],
      },
    ],
  },
  {
    key: 'troubleshooting',
    title: '常见问题',
    icon: <AlertOutlined />,
    description: '先判断是规则问题、数据问题，还是服务异常，减少误报。',
    articles: [
      {
        title: '为什么看不到按钮',
        content: [
          '先看当前账号角色，再看这个角色有没有对应页面权限和动作权限。',
          '如果台账能进但按钮没有，通常是权限没开全，不一定是页面坏了。',
          '二充按钮还会受状态和开关影响，不是所有卡都会显示同一种操作。',
        ],
      },
      {
        title: '为什么提示服务器错误',
        content: [
          '先看是不是后端没启动、接口超时或代理地址错了。',
          '如果只是单个功能出错，再看是不是旧数据、旧表结构或状态值不兼容。',
          '管理员可以先检查健康检查接口，确认是不是服务本身异常。',
        ],
      },
      {
        title: '为什么账单金额和预期不一致',
        content: [
          '先核对卡片是否绑定了正确模板。',
          '再核对该月份是否真的在网，以及这张卡本月是否到了应发周期。',
          '最后再看有没有二充、退回、补提等额外动作影响结果。',
        ],
      },
    ],
  },
  {
    key: 'ops',
    title: '运维与安全',
    icon: <DatabaseOutlined />,
    description: '这部分给管理员使用，重点是稳定、恢复和追溯。',
    articles: [
      {
        title: '商用前必须确认的事',
        content: [
          '服务要能常驻，挂掉后能自动拉起。',
          '每天要有备份，并且至少做过一次恢复演练。',
          '关键动作要能追溯到操作人，包括录卡、改卡、二充、结算和权限修改。',
        ],
      },
      {
        title: '日常巡检看什么',
        content: [
          '先看服务是否正常响应，再看健康检查是否正常。',
          '再看最近有没有大量失败日志、登录异常或二充审核异常。',
          '如果是月结期间，额外关注上传名单、账单生成和结算结果是否完整。',
        ],
      },
    ],
  },
];

const quickLinks = [
  { key: 'entry', title: '录卡', tag: '日常高频', desc: '新增卡片时使用，关系到后续全部结算数据。' },
  { key: 'ledger', title: '台账管理', tag: '核心页面', desc: '查看卡片归属、状态、结算口径和二充状态。' },
  { key: 'monthly', title: '月结对账', tag: '每月必做', desc: '上传在网名单、核对本月处理结果。' },
  { key: 'bills', title: '结算账单', tag: '金额确认', desc: '确认本月应发金额，再执行结算。' },
  { key: 'second-charge', title: '二充管理', tag: '补充动作', desc: '处理二充提交、退回、重提与审核。' },
];

const walkthroughs = [
  {
    key: 'walkthrough-entry',
    title: '录卡操作步骤',
    tone: 'blue',
    summary: '适合一级、二级、三级代理日常新增业务时使用。',
    steps: [
      {
        title: '进入录卡页',
        detail: '从左侧菜单进入“卡片录入”，先确认当前账号属于正确部门，避免录到错误归属。',
        checkpoint: '如果看不到入口，先检查当前角色权限。',
      },
      {
        title: '填写基础信息',
        detail: '依次填写卡号、用户姓名、身份证号、办理日期、联系电话、业务员，以及是否宽带、是否新客。',
        checkpoint: '卡号、日期、业务员和办卡人最容易影响后续台账与结算。',
      },
      {
        title: '提交后回到台账核对',
        detail: '保存成功后，马上去台账确认归属、业务员、结算周期和状态是否正确。',
        checkpoint: '如果这里就不对，后面账单也会跟着不对。',
      },
    ],
  },
  {
    key: 'walkthrough-monthly',
    title: '月结对账步骤',
    tone: 'gold',
    summary: '适合管理员每月固定处理，重点是上传口径别弄反。',
    steps: [
      {
        title: '先确认处理月份',
        detail: '上传的是“上一个使用月份”的在网情况，不是当前自然月。',
        checkpoint: '如果月份选错，整个月的判断都会错位。',
      },
      {
        title: '上传名单并看结果',
        detail: '上传后先看匹配结果，再看哪些卡在网、哪些卡停机、哪些卡没有匹配上。',
        checkpoint: '数量不一致时，优先检查名单口径和卡号格式。',
      },
      {
        title: '去账单页确认金额',
        detail: '月结页确认的是在网结果，账单页确认的是本月实际该发金额，两边都要看。',
        checkpoint: '名单数量和账单数量不同，不一定是错误。',
      },
    ],
  },
  {
    key: 'walkthrough-second-charge',
    title: '二充处理步骤',
    tone: 'purple',
    summary: '适合代理提交和管理员审核，重点看退回原因和重提链路。',
    steps: [
      {
        title: '提交前先确认业务员',
        detail: '业务员信息不完整时，先补对再提交，避免后面金额归属有争议。',
        checkpoint: '提交时报错时，先看业务员是不是空的。',
      },
      {
        title: '退回时写清原因',
        detail: '退回不是简单打回，要明确写清为什么退回、需要改什么。',
        checkpoint: '原因越具体，重提越快，来回沟通越少。',
      },
      {
        title: '修改后重新提交',
        detail: '被退回后，按原因改完再点重新提交，状态会重新回到待审核。',
        checkpoint: '如果看不到重提，先刷新并确认当前状态是不是退回。',
      },
    ],
  },
  {
    key: 'walkthrough-ops',
    title: '管理员日常巡检步骤',
    tone: 'green',
    summary: '适合商用后日常检查，先看服务，再看数据，再看异常。',
    steps: [
      {
        title: '先看服务是否正常',
        detail: '优先看健康检查和系统是否能登录，确认不是服务本身已经掉线。',
        checkpoint: '服务异常时，不要先怀疑页面数据。',
      },
      {
        title: '再看最近异常记录',
        detail: '重点看登录异常、月结异常、二充退回异常和失败操作记录。',
        checkpoint: '同一类错误集中出现时，通常不是单条数据问题。',
      },
      {
        title: '最后确认备份与恢复能力',
        detail: '备份每天有只是起点，还要确认恢复流程仍然可用。',
        checkpoint: '商用系统最怕不是报错，是出了事却恢复不回来。',
      },
    ],
  },
];

const walkthroughToneMap: Record<string, { light: string; border: string; accent: string }> = {
  blue: { light: '#f4f8ff', border: '#d6e4ff', accent: '#1677ff' },
  gold: { light: '#fff9f0', border: '#ffe7ba', accent: '#d48806' },
  purple: { light: '#faf5ff', border: '#efdbff', accent: '#722ed1' },
  green: { light: '#f6ffed', border: '#d9f7be', accent: '#389e0d' },
};

const GuidePage: React.FC = () => {
  const [keyword, setKeyword] = useState('');

  const filteredSections = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return articleSections;
    return articleSections
      .map((section) => ({
        ...section,
        articles: section.articles.filter((article) => {
          const text = [section.title, section.description, article.title, ...article.content].join(' ').toLowerCase();
          return text.includes(q);
        }),
      }))
      .filter((section) => section.articles.length > 0);
  }, [keyword]);

  const resultCount = filteredSections.reduce((sum, section) => sum + section.articles.length, 0);

  return (
    <PageContainer
      title="操作知识库"
      subTitle="把角色分工、流程口径、常见问题和运维说明集中到一个地方"
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Card bordered={false} style={{ borderRadius: 24, overflow: 'hidden' }}>
          <Row gutter={[24, 24]} align="middle">
            <Col xs={24} xl={16}>
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Tag color="blue" style={{ width: 'fit-content', paddingInline: 10, borderRadius: 999 }}>
                  内部操作知识库
                </Tag>
                <Title level={3} style={{ margin: 0 }}>
                  先查说明，再操作，减少误判和返工
                </Title>
                <Paragraph style={{ margin: 0, color: '#595959', fontSize: 15, lineHeight: 1.8 }}>
                  这里不是展示页，而是给日常使用、交接培训、排查问题直接用的说明中心。内容按角色、流程、规则、常见问题和运维五个方向整理。
                </Paragraph>
                <Search
                  allowClear
                  size="large"
                  placeholder="搜索：录卡、月结、二充、归档、业务员、部分完成……"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                />
                <Space wrap>
                  <Tag color="processing">角色分工</Tag>
                  <Tag color="success">业务流程</Tag>
                  <Tag color="warning">规则口径</Tag>
                  <Tag color="error">常见问题</Tag>
                  <Tag>运维与恢复</Tag>
                </Space>
              </Space>
            </Col>
            <Col xs={24} xl={8}>
              <Card size="small" bordered={false} style={{ background: '#f7f8fa', borderRadius: 20 }}>
                <Space direction="vertical" size={10} style={{ width: '100%' }}>
                  <Text strong>你可以在这里找到什么</Text>
                  <Text type="secondary">• 各角色该做什么</Text>
                  <Text type="secondary">• 每月应该按什么顺序处理</Text>
                  <Text type="secondary">• 为什么页面数据看起来不一样</Text>
                  <Text type="secondary">• 出错时先查哪里</Text>
                  <Text type="secondary">• 商用前该做哪些稳定性动作</Text>
                </Space>
              </Card>
            </Col>
          </Row>
        </Card>

        <Row gutter={[16, 16]}>
          <Col xs={24} xxl={18}>
            <Space direction="vertical" size={16} style={{ width: '100%' }}>
              <Card bordered={false} style={{ borderRadius: 24 }}>
                <Title level={5} style={{ marginTop: 0 }}>
                  角色分工
                </Title>
                <Row gutter={[16, 16]}>
                  {roleCards.map((item) => (
                    <Col xs={24} md={12} key={item.key}>
                      <Card size="small" bordered={false} style={{ background: '#f7f8fa', borderRadius: 18, height: '100%' }}>
                        <Space align="start">
                          <div
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: 12,
                              background: `${item.color}15`,
                              color: item.color,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 18,
                              flexShrink: 0,
                            }}
                          >
                            {item.icon}
                          </div>
                          <div>
                            <Text strong>{item.title}</Text>
                            <ul style={{ margin: '10px 0 0', paddingLeft: 18, color: '#595959' }}>
                              {item.points.map((point) => (
                                <li key={point} style={{ marginBottom: 6 }}>
                                  {point}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </Space>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </Card>

              <Card bordered={false} style={{ borderRadius: 24 }}>
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  <div>
                    <Title level={5} style={{ margin: 0 }}>
                      快速入口说明
                    </Title>
                    <Paragraph style={{ margin: '8px 0 0', color: '#595959' }}>
                      不知道该进哪个页面时，先从这里判断。
                    </Paragraph>
                  </div>
                  <List
                    itemLayout="horizontal"
                    dataSource={quickLinks}
                    renderItem={(item) => (
                      <List.Item>
                        <List.Item.Meta
                          avatar={<FileSearchOutlined style={{ fontSize: 20, color: '#1677ff' }} />}
                          title={
                            <Space wrap>
                              <span>{item.title}</span>
                              <Tag>{item.tag}</Tag>
                            </Space>
                          }
                          description={item.desc}
                        />
                      </List.Item>
                    )}
                  />
                </Space>
              </Card>

              <Card bordered={false} style={{ borderRadius: 24 }} id="walkthroughs">
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  <div>
                    <Title level={5} style={{ margin: 0 }}>
                      按步骤操作
                    </Title>
                    <Paragraph style={{ margin: '8px 0 0', color: '#595959' }}>
                      这部分按实际操作顺序来写，适合照着做，也适合给新人培训时直接使用。
                    </Paragraph>
                  </div>

                  <Row gutter={[16, 16]}>
                    {walkthroughs.map((item) => {
                      const tone = walkthroughToneMap[item.tone];
                      return (
                        <Col xs={24} xl={12} key={item.key}>
                          <Card
                            size="small"
                            bordered={false}
                            style={{
                              background: tone.light,
                              borderRadius: 20,
                              border: `1px solid ${tone.border}`,
                              height: '100%',
                            }}
                          >
                            <Space direction="vertical" size={14} style={{ width: '100%' }}>
                              <div>
                                <Space size={10} align="center" wrap>
                                  <div
                                    style={{
                                      width: 34,
                                      height: 34,
                                      borderRadius: 12,
                                      background: tone.accent,
                                      color: '#fff',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: 16,
                                    }}
                                  >
                                    <OrderedListOutlined />
                                  </div>
                                  <Text strong style={{ fontSize: 16 }}>
                                    {item.title}
                                  </Text>
                                </Space>
                                <Paragraph style={{ margin: '10px 0 0', color: '#595959' }}>
                                  {item.summary}
                                </Paragraph>
                              </div>

                              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                                {item.steps.map((step, index) => (
                                  <div
                                    key={step.title}
                                    style={{
                                      display: 'grid',
                                      gridTemplateColumns: '44px 1fr',
                                      gap: 12,
                                      alignItems: 'start',
                                      padding: 14,
                                      borderRadius: 16,
                                      background: '#fff',
                                      border: '1px solid rgba(0,0,0,0.04)',
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: 44,
                                        height: 44,
                                        borderRadius: 14,
                                        background: `${tone.accent}15`,
                                        color: tone.accent,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontWeight: 700,
                                        fontSize: 18,
                                      }}
                                    >
                                      {index + 1}
                                    </div>
                                    <div>
                                      <Text strong>{step.title}</Text>
                                      <Paragraph style={{ margin: '8px 0 0', color: '#595959', lineHeight: 1.75 }}>
                                        {step.detail}
                                      </Paragraph>
                                      <div
                                        style={{
                                          marginTop: 10,
                                          padding: '8px 10px',
                                          borderRadius: 12,
                                          background: tone.light,
                                          color: '#595959',
                                        }}
                                      >
                                        <Text strong style={{ color: tone.accent }}>
                                          检查点：
                                        </Text>{' '}
                                        {step.checkpoint}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </Space>
                            </Space>
                          </Card>
                        </Col>
                      );
                    })}
                  </Row>
                </Space>
              </Card>

              <Card bordered={false} style={{ borderRadius: 24 }}>
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  <div>
                    <Title level={5} style={{ margin: 0 }}>
                      知识条目
                    </Title>
                    <Paragraph style={{ margin: '8px 0 0', color: '#595959' }}>
                      {keyword ? `当前找到 ${resultCount} 条相关内容。` : '按主题展开阅读，适合培训、交接和排查问题时直接查。'}
                    </Paragraph>
                  </div>

                  {filteredSections.length ? (
                    filteredSections.map((section) => (
                      <Card
                        key={section.key}
                        id={section.key}
                        size="small"
                        bordered={false}
                        style={{ background: '#fafbfc', borderRadius: 18 }}
                      >
                        <Space direction="vertical" size={12} style={{ width: '100%' }}>
                          <Space>
                            <span style={{ color: '#1677ff', fontSize: 18 }}>{section.icon}</span>
                            <div>
                              <Text strong style={{ fontSize: 16 }}>
                                {section.title}
                              </Text>
                              <div style={{ color: '#8c8c8c', marginTop: 2 }}>{section.description}</div>
                            </div>
                          </Space>

                          <Collapse
                            bordered={false}
                            ghost
                            items={section.articles.map((article) => ({
                              key: article.title,
                              label: <Text strong>{article.title}</Text>,
                              children: (
                                <Space direction="vertical" size={10} style={{ width: '100%' }}>
                                  {article.content.map((line) => (
                                    <Paragraph key={line} style={{ margin: 0, color: '#595959', lineHeight: 1.85 }}>
                                      {line}
                                    </Paragraph>
                                  ))}
                                </Space>
                              ),
                            }))}
                          />
                        </Space>
                      </Card>
                    ))
                  ) : (
                    <Card size="small" bordered={false} style={{ background: '#fafbfc', borderRadius: 18 }}>
                      <Text type="secondary">没有找到相关内容，请换个关键词。</Text>
                    </Card>
                  )}
                </Space>
              </Card>
            </Space>
          </Col>

          <Col xs={24} xxl={6}>
            <Space direction="vertical" size={16} style={{ width: '100%' }}>
              <Card bordered={false} style={{ borderRadius: 24 }}>
                <Title level={5} style={{ marginTop: 0 }}>
                  导航目录
                </Title>
                <Anchor
                  affix={false}
                  items={[
                    { key: 'walkthroughs', href: '#walkthroughs', title: '按步骤操作' },
                    ...articleSections.map((item) => ({
                      key: item.key,
                      href: `#${item.key}`,
                      title: item.title,
                    })),
                  ]}
                />
              </Card>

              <Card bordered={false} style={{ borderRadius: 24 }}>
                <Title level={5} style={{ marginTop: 0 }}>
                  使用建议
                </Title>
                <Space direction="vertical" size={10}>
                  <Text type="secondary">新人培训：先看“角色分工”和“业务流程”</Text>
                  <Text type="secondary">月结前：先看“业务流程”和“规则说明”</Text>
                  <Text type="secondary">页面异常：先看“常见问题”</Text>
                  <Text type="secondary">上线前：看“运维与安全”</Text>
                </Space>
              </Card>
            </Space>
          </Col>
        </Row>
      </Space>
    </PageContainer>
  );
};

export default GuidePage;
