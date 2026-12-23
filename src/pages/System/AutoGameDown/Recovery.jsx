import {Button, Form, Input, InputNumber, message, Modal, Switch} from "antd";
import React, {useState} from "react";
import {useTranslation} from "react-i18next";
import {saveAutoCheck2Api} from "../../../api/autoCheckApi.jsx";
import DstEmoji from "../../DstServerList/DstEmoji/index.jsx";
import style from "../../DstServerList/index.module.css";

function formValues(row) {
    return {
        enable: row.enable === 1,
        interval: row.interval,
        announcement: row.announcement,
        sleep: row.sleep,
        times: row.times,
    }
}

export default function Recovery({autoCheck}) {
    const {t} = useTranslation()
    const [form] = Form.useForm()
    const [saving, setSaving] = useState(false)
    const [open, setOpen] = useState(false)
    const {clusterName, checkType, uuid, levelName} = autoCheck

    async function save(values) {
        setSaving(true)
        try {
            const resp = await saveAutoCheck2Api(clusterName, {...values, clusterName, checkType, uuid})
            if (resp?.code !== 200 || !resp.data) {
                message.error(resp?.msg || t('backup.save.error'))
                return
            }
            form.setFieldsValue(formValues(resp.data))
            message.success(t('backup.save.ok'))
        } catch (err) {
            message.error(err.response?.data?.msg || t('backup.save.error'))
        } finally {
            setSaving(false)
        }
    }

    function numberField(name, label, unit, max) {
        return <Form.Item name={name} label={t(label)}
                          rules={[{required: true, type: 'integer', min: 1, max}]}>
            <InputNumber min={1} max={max} precision={0} addonAfter={t(unit)} style={{width: 160}}/>
        </Form.Item>
    }

    return <>
        <Modal title={t('setting.autoGameDown.emoji.title')} open={open} onCancel={() => setOpen(false)} footer={null}>
            <DstEmoji/>
        </Modal>
        <Form form={form} initialValues={formValues(autoCheck)} disabled={saving} onFinish={save}
              labelCol={{sm: {span: 5}}} wrapperCol={{sm: {span: 17}}}>
            {checkType !== 'UPDATE_GAME' && <>
                <Form.Item label={t('setting.autoGameDown.levelName')}>{levelName}</Form.Item>
                <Form.Item tooltip={t('setting.autoGameDown.uuid.tooltip')} label={t('setting.autoGameDown.uuid')}>
                    {uuid}
                </Form.Item>
            </>}
            <Form.Item label={t('setting.autoGameDown.enable')} name="enable" valuePropName="checked">
                <Switch checkedChildren={t('switch.open')} unCheckedChildren={t('switch.close')}/>
            </Form.Item>
            {checkType !== 'LEVEL_DOWN' && <>
                <Form.Item label={t('setting.timedTask.column.announcement')} name="announcement"
                           extra={<Button type="link" onClick={() => setOpen(true)}>{t('setting.autoGameDown.viewEmoji')}</Button>}>
                    <Input.TextArea className={style.icon} rows={4} maxLength={1000}
                                    placeholder={t('setting.announcement.placeholder')}/>
                </Form.Item>
                {numberField('sleep', 'setting.delay.label', 'setting.delay.unit', 3600)}
                {numberField('times', 'setting.announcementCount.label', 'setting.announcementCount.unit', 30)}
            </>}
            {numberField('interval', 'setting.detectionInterval.label', 'backup.snapshotBackup.interval.minute', 1440)}
            <Form.Item label={t('panel.action')}>
                <Button type="primary" htmlType="submit" loading={saving}>{t('backup.save')}</Button>
            </Form.Item>
        </Form>
    </>
}
