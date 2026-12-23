import React, {useEffect, useState} from "react";
import {useParams} from "react-router-dom";
import {useTranslation} from "react-i18next";

import {Alert, Button, Form, InputNumber, message, Skeleton, Switch} from "antd";
import {backupError, getBackupSnapshotsSettingApi, saveBackupSnapshotsSettingApi} from "../../../api/backupApi.jsx";


export default () => {

    const {cluster} = useParams()
    const {t} = useTranslation()

    const [form] = Form.useForm()
    const [loading, setLoading] = useState(true)
    const [loaded, setLoaded] = useState(false)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        let current = true
        setLoading(true)
        setLoaded(false)
        getBackupSnapshotsSettingApi(cluster)
            .then(({data}) => {
                if (!current) return
                form.setFieldsValue({
                    enable: data.enable === 1,
                    isCSave: data.isCSave === 1,
                    interval: data.interval,
                    maxSnapshots: data.maxSnapshots,
                })
                setLoaded(true)
            })
            .catch(error => {
                if (current) message.error(backupError(error, t('backup.snapshotBackup.fetch.error')))
            })
            .finally(() => {
                if (current) setLoading(false)
            })
        return () => { current = false }
    }, [cluster, form, t])

    const save = async values => {
        setSaving(true)
        try {
            await saveBackupSnapshotsSettingApi(cluster, values)
            message.success(t('backup.save.ok'))
        } catch (error) {
            message.error(backupError(error, t('backup.save.error')))
        } finally {
            setSaving(false)
        }
    }

    return (<>
        <Alert
            message={t('backup.tips2')}
            type="warning" showIcon closable/>
        <br/>
        <Alert
            message={t('backup.tips3')}
            type="info" showIcon closable/>
        <br/>
        <Skeleton loading={loading}>
            <Form
                form={form}
                labelCol={{
                    span: 3,
                }}
                disabled={!loaded || saving}
                onFinish={save}
            >
                <Form.Item
                    label={t('backup.snapshotBackup.enable')}
                    name='enable'
                    valuePropName="checked"
                >
                    <Switch checkedChildren={t('switch.open')} unCheckedChildren={t('switch.close')}/>
                </Form.Item>
                <Form.Item
                    label={t('backup.snapshotBackup.c_save()')}
                    name='isCSave'
                    tooltip={t('backup.snapshotBackup.c_save.tooltip')}
                    valuePropName="checked"
                >
                    <Switch checkedChildren={t('switch.open')} unCheckedChildren={t('switch.close')}/>
                </Form.Item>
                <Form.Item
                    label={t('backup.snapshotBackup.interval')}
                    name='interval'
                    rules={[{required: true, type: 'integer', min: 1}]}
                >
                    <InputNumber
                        addonAfter={t('backup.snapshotBackup.interval.minute')}
                        style={{width: 120,}}
                        min={1}
                        precision={0}
                        placeholder={t('setting.detectionInterval.placeholder')}/>
                </Form.Item>
                <Form.Item
                    label={t('backup.snapshotBackup.maxSnapshots')}
                    name='maxSnapshots'
                    rules={[{required: true, type: 'integer', min: 1}]}
                >
                    <InputNumber
                        style={{width: 120,}}
                        min={1}
                        precision={0}
                        placeholder={t('backup.snapshotBackup.maxSnapshots.placeholder')}/>
                </Form.Item>
                <Form.Item
                    label={t("backup.snapshotBackup.action")}
                >
                    <Button type="primary" htmlType="submit" loading={saving}>{t("backup.save")}</Button>
                </Form.Item>
            </Form>
        </Skeleton>
    </>)
}