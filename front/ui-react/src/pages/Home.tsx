import HomeServerSummary from './HomeServerSummary';
import { resolveOas32OperationServers } from '../schema/oas32OperationServers';
import { getOpenApiSpecificationFeatures, isRecord } from 'knife4j-core';
import { type ReactNode, useMemo } from 'react';
import { Alert, Card, Col, Empty, Progress, Row, Space, Spin, Tag, theme, Tooltip, Typography } from 'antd';
import {
  ApiOutlined,
  CloudServerOutlined,
  CodeOutlined,
  FileProtectOutlined,
  InfoCircleOutlined,
  LinkOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
  TagsOutlined,
  UserOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { dereferenceOasReferenceObject, isOpenApi31Version } from 'knife4j-core';
import { useGroup } from '../context/GroupContext';
import { useSettings } from '../context/SettingsContext';
import DescriptionText from '../components/DescriptionText';
import HttpMethodBadge, { getHttpMethodVisual } from '../components/HttpMethodBadge';
import Markdown from '../components/Markdown';
import { getCustomHomeMarkdown } from '../utils/knife4jSettings';
import knife4jMark from '../assets/logo/knife4j-next-mark.svg';
import { currentHomeOrigin, normalizeHomeHost, resolveHomeHostLabel, resolveHomeServers } from './homeServerInfo';
import { collectSpecificationExtensions, type DisplayExtension } from './homeSpecificationExtensions';
import { buildHomeStats } from './homeStats';

const { Title, Text, Paragraph, Link } = Typography;

export default function Home() {
  const { t } = useTranslation();
  const { activeSwaggerGroup, operationRetrievalUri, swaggerDoc, menuTags, loading } = useGroup();
  const { settings } = useSettings();
  const { token } = theme.useToken();
  const customHomeMarkdown = getCustomHomeMarkdown(settings);
  const pageOrigin = currentHomeOrigin();

  const servers = useMemo(
    () => resolveHomeServers(swaggerDoc, pageOrigin, operationRetrievalUri),
    [pageOrigin, swaggerDoc, operationRetrievalUri],
  );
  const serverMetadata32 = useMemo(
    () =>
      swaggerDoc && getOpenApiSpecificationFeatures(swaggerDoc.openapi)?.family === '3.2'
        ? resolveOas32OperationServers(swaggerDoc, null, operationRetrievalUri)
        : null,
    [swaggerDoc, operationRetrievalUri],
  );

  const stats = useMemo(() => buildHomeStats(swaggerDoc, menuTags), [swaggerDoc, menuTags]);

  if (loading) {
    return <Spin style={{ display: 'block', margin: '80px auto' }} />;
  }

  if (!swaggerDoc) {
    return (
      <div style={{ padding: 48 }}>
        <Empty description={t('home.noData')} />
      </div>
    );
  }

  if (customHomeMarkdown) {
    return (
      <div style={{ padding: 20 }}>
        <Card size="small" styles={{ body: { padding: 24 } }}>
          <Markdown source={customHomeMarkdown} />
        </Card>
      </div>
    );
  }

  const { info } = swaggerDoc;
  const specLabel = swaggerDoc.openapi
    ? `OpenAPI ${swaggerDoc.openapi}`
    : swaggerDoc.swagger
      ? `Swagger ${swaggerDoc.swagger}`
      : 'OpenAPI';

  const versionLabel = info.version ? (/^v/i.test(info.version) ? info.version : `v${info.version}`) : '-';
  const hostLabel = resolveHomeHostLabel(swaggerDoc, servers, pageOrigin);
  const sourceHost = normalizeHomeHost(swaggerDoc.host, pageOrigin);

  const rawSecuritySchemes = swaggerDoc.components?.securitySchemes ?? swaggerDoc.securityDefinitions;
  const securitySchemes = isRecord(rawSecuritySchemes) ? rawSecuritySchemes : {};
  const securitySchemeCount = Object.keys(securitySchemes).length;

  const tagTotalOps = stats.topTags.reduce((sum, it) => sum + it.count, 0);
  const maxTagCount = stats.topTags[0]?.count ?? 0;

  const heroBg = 'var(--k4j-hero-bg)';
  const heroSummary = typeof info.summary === 'string' && info.summary.trim().length > 0 ? info.summary : undefined;
  const heroDescription =
    typeof info.description === 'string' && info.description.trim().length > 0 && info.description !== heroSummary
      ? info.description
      : undefined;
  const infoExtensions = collectSpecificationExtensions(info);
  const contactExtensions = collectSpecificationExtensions(info.contact);
  const licenseExtensions = collectSpecificationExtensions(info.license);

  const hasContactInfo = !!(
    info.contact?.name ||
    info.contact?.email ||
    info.contact?.url ||
    contactExtensions.length > 0
  );
  const hasLicense = !!(
    info.license?.name ||
    info.license?.url ||
    info.license?.identifier ||
    licenseExtensions.length > 0
  );
  const hasTerms = !!info.termsOfService;
  const sourceRows = [
    { key: 'groupName', label: 'home.meta.groupName', value: activeSwaggerGroup?.name, icon: <TagsOutlined /> },
    { key: 'apiDocs', label: 'home.meta.apiDocs', value: activeSwaggerGroup?.url, icon: <LinkOutlined /> },
    {
      key: 'location',
      label: 'home.meta.location',
      value: activeSwaggerGroup?.location,
      icon: <CloudServerOutlined />,
    },
    { key: 'host', label: 'home.meta.host', value: sourceHost, icon: <CloudServerOutlined /> },
    { key: 'basePath', label: 'home.meta.basePath', value: swaggerDoc.basePath, icon: <LinkOutlined /> },
  ].flatMap((row) => (typeof row.value === 'string' && row.value.length > 0 ? [{ ...row, value: row.value }] : []));
  const hasSourceInfo = sourceRows.length > 0;
  const hasAnyMeta =
    hasSourceInfo || hasContactInfo || hasLicense || hasTerms || servers.length > 0 || infoExtensions.length > 0;

  const summaryCards = [
    {
      key: 'apis',
      label: t('home.stats.apis'),
      value: stats.total,
      icon: <ApiOutlined />,
      color: token.colorPrimary,
      background: token.colorPrimaryBg,
    },
    {
      key: 'group',
      label: t('home.stats.group'),
      value: activeSwaggerGroup?.name || '-',
      icon: <TagsOutlined />,
      color: token.colorSuccess,
      background: token.colorSuccessBg,
    },
    {
      key: 'version',
      label: t('home.stats.version'),
      value: versionLabel,
      icon: <CodeOutlined />,
      color: token.colorWarning,
      background: token.colorWarningBg,
    },
    {
      key: 'host',
      label: t('home.stats.host'),
      value: hostLabel,
      icon: <CloudServerOutlined />,
      color: token.colorInfo,
      background: token.colorInfoBg,
    },
  ];

  const renderSummaryCard = (item: (typeof summaryCards)[number]) => (
    <Card
      hoverable
      size="small"
      style={{ boxShadow: 'var(--k4j-shadow-xs)' }}
      styles={{ body: { padding: '16px 18px', minHeight: 86 } }}
    >
      <div className="knife4j-home-stat-content">
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: '0 0 42px',
            width: 42,
            height: 42,
            borderRadius: 10,
            color: item.color,
            background: item.background,
            fontSize: 19,
          }}
        >
          {item.icon}
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <Text
            style={{
              color: token.colorTextSecondary,
              display: 'block',
              fontSize: 12.5,
              fontWeight: 500,
              marginBottom: 4,
              whiteSpace: 'nowrap',
            }}
          >
            {item.label}
          </Text>
          <Tooltip title={typeof item.value === 'string' ? item.value : undefined}>
            <div
              style={{
                color: token.colorText,
                fontSize: typeof item.value === 'number' ? 23 : 17,
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                lineHeight: '24px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {item.value}
            </div>
          </Tooltip>
        </div>
      </div>
    </Card>
  );

  const renderMetaRow = (key: string, label: string, icon: ReactNode, value: ReactNode, mono = false) => (
    <div
      key={key}
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(112px, 34%) minmax(0, 1fr)',
        gap: 12,
        padding: '10px 0',
        borderBottom: `1px solid ${token.colorBorderSecondary}`,
      }}
    >
      <Space
        size={6}
        style={{
          minWidth: 0,
          color: token.colorText,
          alignSelf: key === 'servers' && serverMetadata32 ? 'start' : undefined,
        }}
      >
        <span style={{ color: token.colorPrimary }}>{icon}</span>
        <Text style={{ color: token.colorText, fontSize: 13, whiteSpace: 'nowrap' }}>{t(label)}</Text>
      </Space>
      <div
        style={{
          minWidth: 0,
          color: token.colorText,
          fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' : undefined,
          fontSize: 13,
          lineHeight: '20px',
          overflowWrap: 'anywhere',
        }}
      >
        {value}
      </div>
    </div>
  );

  const renderExtensionList = (extensions: DisplayExtension[]) => (
    <Space orientation="vertical" size={2} style={{ width: '100%' }}>
      {extensions.map((extension) => (
        <span key={extension.key} style={{ display: 'block', overflowWrap: 'anywhere' }}>
          <Text style={{ color: token.colorText, fontSize: 12 }}>{extension.key}: </Text>
          <Text style={{ fontSize: 12 }}>{extension.value}</Text>
        </span>
      ))}
    </Space>
  );

  return (
    <div className="knife4j-home" style={{ padding: 20 }}>
      {/* Hero */}
      <div
        className="knife4j-home-hero"
        style={{
          position: 'relative',
          padding: '24px 28px',
          borderRadius: 12,
          color: token.colorText,
          background: heroBg,
          border: '1px solid var(--k4j-hero-border)',
          overflow: 'hidden',
          marginBottom: 16,
          boxShadow: 'var(--k4j-shadow-sm)',
        }}
      >
        <img
          src={knife4jMark}
          alt=""
          aria-hidden
          style={{
            position: 'absolute',
            right: -18,
            bottom: -26,
            width: 196,
            height: 196,
            opacity: 0.07,
            pointerEvents: 'none',
          }}
        />
        <Space size={8} wrap style={{ marginBottom: 10 }}>
          <Tag
            style={{
              color: 'var(--k4j-primary-text)',
              background: 'var(--k4j-primary-soft)',
              border: '1px solid var(--k4j-primary-soft-border)',
              borderRadius: 999,
              padding: '1px 10px',
              fontWeight: 600,
              margin: 0,
            }}
          >
            <CodeOutlined /> {specLabel}
          </Tag>
          <Tag
            style={{
              color: 'var(--k4j-hero-version-text)',
              background: 'var(--k4j-hero-code-bg)',
              border: '1px solid var(--k4j-hero-code-border)',
              borderRadius: 999,
              padding: '1px 10px',
              fontFamily: 'var(--k4j-font-mono)',
              fontWeight: 600,
              margin: 0,
            }}
          >
            {versionLabel}
          </Tag>
          {stats.deprecatedCount > 0 && (
            <Tag
              style={{
                color: 'var(--k4j-badge-warning-text)',
                background: 'var(--k4j-badge-warning-bg)',
                border: '1px solid var(--k4j-badge-warning-border)',
                borderRadius: 999,
                padding: '1px 10px',
                fontWeight: 600,
                margin: 0,
              }}
            >
              <WarningOutlined /> {stats.deprecatedCount} {t('home.deprecated')}
            </Tag>
          )}
        </Space>
        <Title
          level={1}
          style={{
            color: 'var(--k4j-text-primary)',
            margin: 0,
            fontSize: 24,
            fontWeight: 700,
            lineHeight: 1.3,
            letterSpacing: -0.2,
          }}
        >
          {info.title ?? 'Unknown'}
        </Title>
        {heroSummary && (
          <Paragraph
            style={{
              color: 'var(--k4j-text-secondary)',
              marginTop: 8,
              marginBottom: 0,
              maxWidth: 900,
              fontSize: 14,
            }}
          >
            <Markdown source={heroSummary} />
          </Paragraph>
        )}
        {heroDescription && (
          <Paragraph
            style={{
              color: 'var(--k4j-text-secondary)',
              marginTop: heroSummary ? 6 : 8,
              marginBottom: 0,
              maxWidth: 900,
              fontSize: 13.5,
            }}
          >
            <Markdown source={heroDescription} preserveLineBreaks />
          </Paragraph>
        )}
      </div>

      {/* Stats */}
      <div className="knife4j-home-stats">
        {summaryCards.map((item) => (
          <div key={item.key}>{renderSummaryCard(item)}</div>
        ))}
      </div>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        {/* Method distribution */}
        <Col xs={24} lg={14}>
          <Card
            title={
              <Space>
                <ApiOutlined />
                <span>{t('home.apiStats')}</span>
                <Text style={{ color: token.colorText, fontSize: 12, fontWeight: 'normal' }}>
                  {t('home.methodDistribution')}
                </Text>
              </Space>
            }
            size="small"
          >
            <Row gutter={[12, 12]}>
              {Object.keys(stats.counts)
                .filter((m) => stats.counts[m] > 0)
                .map((m) => {
                  const c = stats.counts[m];
                  const pct = stats.total > 0 ? Math.round((c / stats.total) * 100) : 0;
                  const visual = getHttpMethodVisual(m);
                  const isOas32Doc = Boolean(swaggerDoc.openapi?.startsWith('3.2.'));
                  return (
                    <Col key={m} xs={12} sm={8} md={6} lg={6} xl={6}>
                      <div
                        style={{
                          padding: '10px 12px',
                          border: `1px solid ${token.colorBorderSecondary}`,
                          borderRadius: 8,
                          background: 'var(--k4j-bg-subtle)',
                        }}
                      >
                        <div
                          style={{
                            alignItems: 'center',
                            display: 'flex',
                            justifyContent: 'space-between',
                          }}
                        >
                          <HttpMethodBadge method={m} size="sm" preserveCase={isOas32Doc} />
                          <span
                            style={{
                              fontSize: 18,
                              fontWeight: 700,
                              fontVariantNumeric: 'tabular-nums',
                              color: token.colorText,
                            }}
                          >
                            {c}
                          </span>
                        </div>
                        <Progress
                          aria-label={`${t('home.methodDistribution')}: ${isOas32Doc ? m : m.toUpperCase()}`}
                          percent={pct}
                          showInfo={false}
                          strokeColor={visual.accent}
                          size="small"
                          style={{ marginTop: 8, marginBottom: 0 }}
                        />
                        <Text style={{ color: token.colorTextSecondary, fontSize: 12 }}>{pct}%</Text>
                      </div>
                    </Col>
                  );
                })}
              {stats.total === 0 && (
                <Col span={24}>
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('home.noOperations')} />
                </Col>
              )}
            </Row>
          </Card>

          {/* Tag ranking */}
          <Card
            title={
              <Space>
                <TagsOutlined />
                <span>{t('home.tagRanking')}</span>
                <Text style={{ color: token.colorText, fontSize: 12, fontWeight: 'normal' }}>
                  {t('home.tagRanking.desc')}
                </Text>
              </Space>
            }
            size="small"
            style={{ marginTop: 16 }}
          >
            {stats.topTags.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('home.noTags')} />
            ) : (
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {stats.topTags.slice(0, 12).map((item) => {
                  const pct = maxTagCount > 0 ? Math.round((item.count / maxTagCount) * 100) : 0;
                  return (
                    <div key={item.tag} style={{ marginBottom: 10 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 4,
                        }}
                      >
                        <Space size={6}>
                          <Text strong style={{ fontSize: 13 }}>
                            {item.tag}
                          </Text>
                          {item.deprecated > 0 && (
                            <Tooltip title={t('home.deprecatedCount', { count: item.deprecated })}>
                              <Tag color="orange" style={{ margin: 0, fontSize: 11 }}>
                                <WarningOutlined /> {item.deprecated}
                              </Tag>
                            </Tooltip>
                          )}
                        </Space>
                        <Text style={{ color: token.colorText, fontSize: 12 }}>
                          {item.count} / {tagTotalOps}
                        </Text>
                      </div>
                      <Progress
                        aria-label={`${t('home.tagRanking')}: ${item.tag}`}
                        percent={pct}
                        showInfo={false}
                        strokeColor={token.colorPrimary}
                        size="small"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </Col>

        {/* Meta info */}
        <Col xs={24} lg={10}>
          <Card
            title={
              <Space>
                <InfoCircleOutlined />
                <span>{t('home.docMeta')}</span>
              </Space>
            }
            size="small"
            style={{ height: '100%' }}
          >
            {!hasAnyMeta && securitySchemeCount === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('home.noMeta')} />
            ) : (
              <div>
                {hasSourceInfo && (
                  <>
                    <Text strong style={{ display: 'block', marginBottom: 2, fontSize: 13 }}>
                      {t('home.meta.source')}
                    </Text>
                    {sourceRows.map((row) => renderMetaRow(row.key, row.label, row.icon, row.value, true))}
                  </>
                )}
                {(servers.length > 0 || Boolean(serverMetadata32?.diagnostics.length)) && (
                  <>
                    {renderMetaRow(
                      'servers',
                      'home.meta.servers',
                      <CloudServerOutlined />,
                      <Space orientation="vertical" size={2} style={{ width: '100%' }}>
                        {serverMetadata32?.diagnostics.map((diagnostic) => (
                          <Alert
                            type="warning"
                            key={diagnostic.pointer}
                            title={diagnostic.code}
                            description={diagnostic.reason}
                          />
                        ))}
                        {servers.map((s, idx) =>
                          s.resolution ? (
                            <HomeServerSummary key={s.resolution.source.key} server={s.resolution} />
                          ) : (
                            <Tooltip
                              key={`${s.url}-${idx}`}
                              title={
                                s.description ? (
                                  <span style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                                    {s.description}
                                  </span>
                                ) : undefined
                              }
                            >
                              <span style={{ display: 'block' }}>
                                {s.name && (
                                  <Text strong style={{ display: 'block', fontSize: 12, overflowWrap: 'anywhere' }}>
                                    {s.name}
                                  </Text>
                                )}
                                <span
                                  style={{
                                    display: 'block',
                                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                                    fontSize: 12,
                                    overflowWrap: 'anywhere',
                                  }}
                                >
                                  {s.url}
                                </span>
                                {s.description && (
                                  <DescriptionText
                                    type="secondary"
                                    style={{
                                      display: 'block',
                                      fontSize: 12,
                                      lineHeight: '18px',
                                      overflowWrap: 'anywhere',
                                    }}
                                  >
                                    {s.description}
                                  </DescriptionText>
                                )}
                              </span>
                            </Tooltip>
                          ),
                        )}
                      </Space>,
                    )}
                  </>
                )}

                {hasContactInfo && (
                  <>
                    {renderMetaRow(
                      'contact',
                      'home.meta.contact',
                      <UserOutlined />,
                      <Space orientation="vertical" size={2} style={{ width: '100%' }}>
                        {info.contact?.name && <span>{info.contact.name}</span>}
                        {info.contact?.email && (
                          <span>
                            <MailOutlined style={{ marginRight: 4 }} />
                            <Link href={`mailto:${info.contact.email}`}>{info.contact.email}</Link>
                          </span>
                        )}
                        {info.contact?.url && (
                          <span>
                            <LinkOutlined style={{ marginRight: 4 }} />
                            <Link href={info.contact.url} target="_blank" rel="noreferrer">
                              {info.contact.url}
                            </Link>
                          </span>
                        )}
                        {contactExtensions.length > 0 && renderExtensionList(contactExtensions)}
                      </Space>,
                    )}
                  </>
                )}

                {hasLicense && (
                  <>
                    {renderMetaRow(
                      'license',
                      'home.meta.license',
                      <FileProtectOutlined />,
                      <Space orientation="vertical" size={2} style={{ width: '100%' }}>
                        {info.license?.url ? (
                          <Link href={info.license.url} target="_blank" rel="noreferrer">
                            {info.license.name ?? info.license.url}
                          </Link>
                        ) : (
                          info.license?.name && <Text>{info.license.name}</Text>
                        )}
                        {info.license?.identifier && (
                          <Text type="secondary">
                            {t('home.meta.licenseIdentifier')}: {info.license.identifier}
                          </Text>
                        )}
                        {licenseExtensions.length > 0 && renderExtensionList(licenseExtensions)}
                      </Space>,
                    )}
                  </>
                )}

                {infoExtensions.length > 0 && (
                  <>
                    {renderMetaRow(
                      'extensions',
                      'home.meta.extensions',
                      <InfoCircleOutlined />,
                      renderExtensionList(infoExtensions),
                    )}
                  </>
                )}

                {hasTerms && (
                  <>
                    {renderMetaRow(
                      'terms',
                      'home.meta.terms',
                      <SafetyCertificateOutlined />,
                      <Link href={info.termsOfService} target="_blank" rel="noreferrer">
                        {info.termsOfService}
                      </Link>,
                    )}
                  </>
                )}

                {securitySchemeCount > 0 && (
                  <>
                    {renderMetaRow(
                      'security',
                      'home.meta.security',
                      <SafetyCertificateOutlined />,
                      <div>
                        {Object.entries(securitySchemes).map(([name, scheme]) => (
                          <Tag key={name} color="geekblue" style={{ marginBottom: 4 }}>
                            {name} ·{' '}
                            {String(
                              (isOpenApi31Version(swaggerDoc.openapi) && isRecord(scheme)
                                ? dereferenceOasReferenceObject(
                                    scheme,
                                    swaggerDoc as unknown as Record<string, unknown>,
                                    20,
                                    'securityScheme',
                                  ).type
                                : (scheme as { type?: unknown }).type) ?? 'unknown',
                            )}
                          </Tag>
                        ))}
                      </div>,
                    )}
                  </>
                )}
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
