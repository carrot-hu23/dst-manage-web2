import {useEffect, useState} from "react";

import {Tabs, Empty, message} from "antd";

import EmbeddedPage from "../System/EmbeddedPage.jsx";
import {getWebLinkListApi} from "../../api/WebLinkApi.jsx";

export default () => {
    // "https://dstserverlist.top/"
    const [links, setLinks] = useState([])
    useEffect(() => {
        getWebLinkListApi("")
            .then(resp => {
                if (resp.code !== 200) throw new Error(resp.msg)
                setLinks((resp.data || []).filter(link => /^https?:\/\//i.test(link.url)))
            }).catch(erorr => {
            message.error(erorr.message)
        })
    }, [])
    const items = links.map(link => ({
        key: String(link.ID),
        label: link.title,
        children: <div style={{
            width: '100%',
            height: '640px'
        }}>
            <EmbeddedPage url={link.url}
                          width={link.width}
                          height={link.height}
                          title={link.title}/>
        </div>,
    }))

    return <>
        {items.length ? <Tabs items={items}/> : <Empty/>}
    </>
}