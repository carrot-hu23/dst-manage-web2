import {Alert, Button, Input, message, Modal, Space, Table, Upload} from 'antd';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useParams} from "react-router-dom";
import {UploadOutlined} from '@ant-design/icons';
import {useTranslation} from "react-i18next";

import {
    backupDownloadUrl,
    backupError,
    deleteBackupApi,
    getBackupApi,
    renameBackupApi,
    restoreBackupApi,
    uploadBackupApi,
} from '../../../api/backupApi.jsx';
import BackupStatistic from "./Statistic/index.jsx";
import CreateBackUpBtn from "../../Panel/OpBtnGroup/CreateBackUpBtn.jsx";

const MyUploadFile = ({cluster, reload}) => {
    const {t} = useTranslation()
    const [fileList, setFileList] = useState([])
    const [uploading, setUploading] = useState(false)

    const handleUpload = async () => {
        setUploading(true)
        try {
            await uploadBackupApi(cluster, fileList)
            message.success(t('backup.upload.ok'))
            setFileList([])
        } catch (error) {
            message.error(backupError(error, t('error.serverException')))
        } finally {
            setUploading(false)
            reload()
        }
    }

    return (
        <Space>
            <Upload
                multiple
                accept=".zip"
                disabled={uploading}
                fileList={fileList}
                beforeUpload={file => {
                    setFileList(files => [...files, file])
                    return false
                }}
                onRemove={file => setFileList(files => files.filter(item => item.uid !== file.uid))}
            >
                <Button icon={<UploadOutlined/>}>{t('backup.select.File')}</Button>
            </Upload>
            <Button type="primary" onClick={handleUpload} disabled={!fileList.length} loading={uploading}>
                {uploading ? t('backup.uploading') : t('backup.upload')}
            </Button>
        </Space>
    )
}

const Backup = ({showStatistic, active = true}) => {
    const {t} = useTranslation()
    const {cluster} = useParams()
    const [loading, setLoading] = useState(true)
    const [selected, setSelected] = useState([])
    const [backups, setBackups] = useState([])
    const [editing, setEditing] = useState('')
    const [newName, setNewName] = useState('')
    const [renaming, setRenaming] = useState(false)
    const requestId = useRef(0)

    const reload = useCallback(async () => {
        const id = ++requestId.current
        setLoading(true)
        setSelected([])
        try {
            const {data} = await getBackupApi(cluster)
            if (id === requestId.current) {
                setBackups((data || []).sort((a, b) => b.time - a.time))
            }
        } catch (error) {
            if (id === requestId.current) {
                setBackups([])
                message.error(backupError(error, t('error.serverException')))
            }
        } finally {
            if (id === requestId.current) setLoading(false)
        }
    }, [cluster, t])

    useEffect(() => {
        if (active) reload()
        return () => { requestId.current += 1 }
    }, [active, reload])

    const confirmDelete = names => {
        if (!names.length) {
            message.warning(t('backup.select.empty'))
            return
        }
        Modal.confirm({
            title: t('backup.delete.title'),
            content: names.map(name => <div key={name}>{name}</div>),
            okButtonProps: {danger: true},
            onOk: async () => {
                try {
                    await deleteBackupApi(cluster, names)
                    message.success(t('backup.delete.ok'))
                } catch (error) {
                    message.error(backupError(error, t('backup.delete.error')))
                } finally {
                    reload()
                }
            },
        })
    }

    const rename = async () => {
        const stem = newName.trim().replace(/\.zip$/i, '').trim()
        if (!stem) {
            message.warning(t('backup.newBackupName'))
            return
        }
        setRenaming(true)
        try {
            await renameBackupApi(cluster, {fileName: editing, newName: stem + '.zip'})
            message.success(t('backup.rename.ok'))
            setEditing('')
            reload()
        } catch (error) {
            message.error(backupError(error, t('backup.rename.error')))
        } finally {
            setRenaming(false)
        }
    }

    const confirmRestore = fileName => {
        Modal.confirm({
            title: t('backup.restore.title'),
            content: (
                <div>
                    <p><strong>{fileName}</strong></p>
                    <p>{t('backup.restore.desc')}</p>
                    <CreateBackUpBtn cluster={cluster} onCreated={reload}/>
                </div>
            ),
            okText: t('panel.y'),
            cancelText: t('panel.n'),
            onOk: async () => {
                try {
                    await restoreBackupApi(cluster, fileName)
                    message.success(t('backup.restore.ok'))
                } catch (error) {
                    message.error(backupError(error, t('backup.restore.error')))
                }
            },
        })
    }

    const columns = [
        {
            title: t('backup.fileName'),
            dataIndex: 'fileName',
            render: name => <a href={backupDownloadUrl(name)}>{name}</a>,
        },
        {
            title: t('backup.fileSize'),
            dataIndex: 'fileSize',
            render: size => (size / 1024 / 1024).toFixed(2) + ' MB',
            sorter: (a, b) => a.fileSize - b.fileSize,
        },
        {
            title: t('backup.createTime'),
            dataIndex: 'createTime',
            render: value => new Date(value).toLocaleString(),
            sorter: (a, b) => a.time - b.time,
        },
        {
            title: t('backup.action'),
            key: 'action',
            align: 'right',
            render: (_, {fileName}) => (
                <Space size="middle">
                    <Button type="link" onClick={() => confirmRestore(fileName)}>{t('backup.restore')}</Button>
                    <Button type="link" onClick={() => {
                        setEditing(fileName)
                        setNewName(fileName.replace(/\.zip$/i, ''))
                    }}>{t('backup.edit')}</Button>
                    <Button type="link" href={backupDownloadUrl(fileName)}>{t('backup.download')}</Button>
                    <Button type="text" danger onClick={() => confirmDelete([fileName])}>{t('backup.delete')}</Button>
                </Space>
            ),
        },
    ]

    const size = backups.reduce((sum, item) => sum + item.fileSize, 0) / 1024 / 1024 / 1024
    return (
        <>
            <Alert message={t('backup.tips1')} type="info" showIcon style={{marginBottom: 12}}/>
            {showStatistic && <BackupStatistic size={backups.length} data={size.toFixed(4)}/>}
            <Space wrap style={{paddingBottom: 12}}>
                <MyUploadFile key={cluster} cluster={cluster} reload={reload}/>
                <Button type="primary" danger onClick={() => confirmDelete(selected)} disabled={!selected.length || loading}>
                    {t('backup.delete')}
                </Button>
                <Button onClick={reload}>{t('backup.refresh')}</Button>
                <CreateBackUpBtn onCreated={reload}/>
            </Space>
            <Table
                rowKey="fileName"
                loading={loading}
                rowSelection={{selectedRowKeys: selected, onChange: setSelected}}
                scroll={{x: 600}}
                columns={columns}
                dataSource={backups}
                pagination={{defaultPageSize: 10, showSizeChanger: true}}
            />
            <Modal title={t('backup.edit.title')} open={!!editing} confirmLoading={renaming}
                   onOk={rename} onCancel={() => setEditing('')}>
                <p>{t('backup.cur.filename')} {editing}</p>
                <Input allowClear value={newName} onChange={event => setNewName(event.target.value)}
                       placeholder={t('backup.newBackupName')}/>
            </Modal>
        </>
    )
}

export default Backup
