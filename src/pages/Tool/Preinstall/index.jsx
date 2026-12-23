import {Col, Row, Avatar, Alert, Button, Form, Space, Popconfirm, message, Spin, Skeleton} from "antd";
import {
    CheckCard,
} from '@ant-design/pro-components';
import {useEffect, useState} from "react";
import {useParams} from "react-router-dom";
import {useTranslation} from "react-i18next";

import {applyTemplateApi, installedTemplatesApi} from "../../../api/preinstallApi.jsx";

export default ({reload}) => {
    const {t} = useTranslation()
    const {cluster} = useParams()

    const [form] = Form.useForm();
    const [name, setName] = useState("")
    const [spin, setSpin] = useState(false);
    const [loading, setLoading] = useState(false);
    const [preinstalls, setPreinstalls] = useState([]);

    useEffect(() => {
        setLoading(true)
        Promise.all([
            fetch('/misc/preinstall.json').then(response => response.json()),
            installedTemplatesApi()
        ]).then(([catalog, resp]) => {
            if (resp.code !== 200) throw new Error(resp.msg)
            const available = catalog.filter(item => resp.data.includes(item.value))
            setPreinstalls(available)
            setName(available[0]?.value || "")
        }).catch(error => message.error(error.message || t('customCommands.load.error')))
            .finally(() => setLoading(false))
    }, [])

    async function save() {
        if (!name || spin) return
        setSpin(true)
        try {
            const resp = await applyTemplateApi(cluster, name)
            if (resp.code !== 200) throw new Error(resp.msg)
            message.success(t('tool.preinstall.setSuccess'))
            reload?.()
        } catch (error) {
            message.error(error.response?.data?.msg || error.message || t('tool.preinstall.setError'))
        } finally {
            setSpin(false)
        }
    }

    return (
        <>
            <Skeleton loading={loading}>
                <Spin spinning={spin} tip={t('tool.preinstall.replacing')}>
                    <Form form={form} layout="vertical">
                        <Form.Item label={t('tool.preinstall.worldTemplate')}>
                            <CheckCard.Group
                                style={{width: '100%'}}
                                onChange={(value) => {
                                    setName(value)
                                }}
                                value={name}
                            >
                                <Row gutter={[16,16]}>
                                    {preinstalls.map((item, index) => (
                                        <Col key={index} xs={24} sm={12} md={12} lg={8} xl={8}>
                                            <div key={index}>
                                                <CheckCard
                                                    style={{
                                                        width: '100%'
                                                    }}
                                                    avatar={
                                                        <Avatar
                                                            src={item.src}
                                                            size="large"
                                                        />
                                                    }
                                                    title={item.key ? t(`tool.preinstall.preset.${item.key}.name`) : item.name}
                                                    description={item.key ? t(`tool.preinstall.preset.${item.key}.description`) : item.description}
                                                    value={item.value}/>
                                            </div>
                                        </Col>
                                    ))}
                                </Row>

                            </CheckCard.Group>
                        </Form.Item>
                    </Form>

                    <Alert message={t('tool.preinstall.windowsPathWarning')}
                           type="warning" showIcon/>
                    <Alert style={{marginTop: '8px'}}
                           message={t('tool.preinstall.riskWarning')}
                           type="warning" showIcon/>
                    <br/>
                    <Alert style={{marginTop: '8px'}}
                           message={t('tool.preinstall.templateInfoNote')}
                           type="info" showIcon/>
                    <br/><br/>
                    <Space size={8} wrap>
                        <Popconfirm title={t('tool.preinstall.worldTemplate')} description={t('tool.preinstall.riskWarning')}
                                    onConfirm={save} okButtonProps={{danger: true}} disabled={!name || spin}>
                            <Button type="primary" disabled={!name || spin}>{t('cluster.save')}</Button>
                        </Popconfirm>
                    </Space>
                </Spin>
            </Skeleton>
        </>
    )
}