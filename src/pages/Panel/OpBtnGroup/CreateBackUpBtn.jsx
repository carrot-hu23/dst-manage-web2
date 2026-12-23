import {Button, message} from "antd";
import React, {useState} from "react";
import {useParams} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {backupError, createBackupApi} from "../../../api/backupApi.jsx";

export default function CreateBackUpBtn({block, style, cluster, onCreated}) {
    const {t} = useTranslation()
    const [creating, setCreating] = useState(false)
    const params = useParams()

    const createBackup = async () => {
        setCreating(true)
        try {
            await createBackupApi(cluster ?? params.cluster)
            message.success(t('panel.backup.success'))
            onCreated?.()
        } catch (error) {
            message.error(backupError(error, t('panel.backup.error')))
        } finally {
            setCreating(false)
        }
    }

    return (
        <Button block={block} type="primary" onClick={createBackup} loading={creating} style={style}>
            {t('panel.backup.create')}
        </Button>
    )
}
