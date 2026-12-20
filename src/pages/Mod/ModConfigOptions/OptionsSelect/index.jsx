import {Button, Divider, Form, Space, Tooltip} from "antd";
import {useEffect, useState} from "react";
import _ from "lodash";
import { FixedSizeList as List } from 'react-window';
import {useTranslation} from "react-i18next";

import Select2 from "../../component/Select2.jsx";
import {generateUUID} from "../../../../utils/dateUitls";

const OptionSelect = ({mod, defaultConfigOptionsRef, modConfigOptionsRef}) => {

    const {t} = useTranslation()
    const defaultConfigOptions = defaultConfigOptionsRef.current

    useEffect(() => {

    }, []);

    // eslint-disable-next-line no-unused-vars
    const handleFormChange = (changedValues, allValues) => {
        const root = modConfigOptionsRef.current
        // eslint-disable-next-line no-restricted-syntax
        for (const fieldName in changedValues) {
            // eslint-disable-next-line no-prototype-builtins
            if (changedValues.hasOwnProperty(fieldName)) {
                const fieldValue = changedValues[fieldName];
                // console.log(`Field ${fieldName} changed to ${fieldValue}`);

                _.set(root, `${mod.modid}.${fieldName}`, fieldValue);
                // 同时把 默认的配置 也更新下
                const newDefaultValue = _.cloneDeep(defaultConfigOptionsRef.current)
                // _.set(newDefaultValue, `"${mod.modid}".${fieldName}`, fieldValue)
                console.log("newDefaultValue.get(mod.modid): ", newDefaultValue.get(mod.modid))
                if (newDefaultValue.get(mod.modid) === undefined || newDefaultValue.get(mod.modid) === null) {
                    const obj = {
                        [fieldName]: fieldValue
                    }
                    newDefaultValue.set(mod.modid, obj)
                } else {
                    newDefaultValue.get(mod.modid)[`${fieldName}`] = fieldValue
                }
                console.log("defaultValuesMap: ", defaultConfigOptionsRef.current)
                defaultConfigOptionsRef.current = newDefaultValue
                console.log("newDefaultValue: ", newDefaultValue)
            }
        }
        modConfigOptionsRef.current = root
        console.log("new modConfigOptionsRef", modConfigOptionsRef.current)
    };

    const configurationOptions = mod?.mod_config?.configuration_options !== undefined? mod?.mod_config?.configuration_options?.filter((item) => item.options !== undefined).map(item=>item):[]
    console.log("configurationOptions", configurationOptions.length)

    const [pageHeight, setPageHeight] = useState(0);

    useEffect(() => {
        const updatePageHeight = () => {
            setPageHeight(window.innerHeight);
        };

        window.addEventListener('resize', updatePageHeight);
        updatePageHeight();

        return () => {
            window.removeEventListener('resize', updatePageHeight);
        };
    }, []);

    const fiftyVhHeight = pageHeight * 0.85;

    return (
        <>
            <Form
                onValuesChange={handleFormChange}
                name="basic"
                labelCol={{
                    span: 8,
                }}
                wrapperCol={{
                    span: 14,
                }}
            >
                {mod?.mod_config?.configuration_options !== undefined && configurationOptions.length > 30 && (
                    <List
                        height={fiftyVhHeight}
                        itemCount={configurationOptions.length}
                        itemSize={60}
                        // width={500}
                    >
                        {({index, style })=>{
                            const item = configurationOptions[index]
                            if (item?.options?.length === 1 && item?.options[0]?.data === item?.default && !item?.options[0]?.description) {
                                // 在DST中,如果label为空字符串,就直接是显示空白行,这里用||会导致label为空也显示name,为了跟DST保持一样使用了??
                                return <div style={style}>
                                    <Divider key={generateUUID()}>
                                        <span style={{fontSize: "14px", fontWeight: "600"}}>
                                        {item.label || item.name}</span>
                                    </Divider>
                                </div>
                            }
                            // TODO 还不知道哪些mod是这样的作为标题的,我目前没有发现
                            if (item.name === 'Title' || item.name === '') {
                                if (item.label === '') {
                                    return ""
                                }
                                return  <div style={style}>
                                    <Divider key={generateUUID()}>
                                        <span style={{fontSize: "14px", fontWeight: "600"}}>{item.label} {t('mod.config.title')}</span>
                                    </Divider>
                                </div>
                            }

                            let defaultValue
                            if (defaultConfigOptions.get(`${mod.modid}`) !== undefined && defaultConfigOptions.get(`${mod.modid}`) !== null) {
                                defaultValue = defaultConfigOptions.get(`${mod.modid}`)[`${item.name}`]
                            } else {
                                defaultValue = undefined
                            }
                            return <Tooltip title={item?.hover}>
                                <div style={style}>
                                    <Select2 key={generateUUID()} item={item} defaultValue={defaultValue}/>
                                </div>
                            </Tooltip>
                        }}
                    </List>
                )}
                {mod?.mod_config?.configuration_options !== undefined && configurationOptions.length <= 30 &&(
                    mod.mod_config.configuration_options
                        .filter((item) => item.options !== undefined)
                        .map((item) =>
                                // eslint-disable-next-line react/jsx-key
                            {
                                // 例如2928810007,2334209327都是这样的,options只有一个,而且就只是默认值,并且该项的description没有内容
                                if (item?.options?.length === 1 && item?.options[0]?.data === item?.default && !item?.options[0]?.description) {
                                    // 在DST中,如果label为空字符串,就直接是显示空白行,这里用||会导致label为空也显示name,为了跟DST保持一样使用了??
                                    return <Divider key={generateUUID()}><span style={{
                                        fontSize: "14px",
                                        fontWeight: "600"
                                    }}>{item.label || item.name}</span></Divider>
                                }
                                // TODO 还不知道哪些mod是这样的作为标题的,我目前没有发现
                                if (item.name === 'Title' || item.name === '' || item.name === null || item.name === undefined) {
                                    if (item.label === '') {
                                        return ""
                                    }
                                    return <Divider key={generateUUID()}><span
                                        style={{fontSize: "14px", fontWeight: "600"}}>{item.label} {t('mod.config.title')}</span></Divider>
                                }

                                let defaultValue
                                if (defaultConfigOptions.get(`${mod.modid}`) !== undefined && defaultConfigOptions.get(`${mod.modid}`) !== null) {
                                    console.log(defaultConfigOptions.get(`${mod.modid}`))
                                    defaultValue = defaultConfigOptions.get(`${mod.modid}`)[`${item.name}`]
                                } else {
                                    defaultValue = undefined
                                }
                                return <Tooltip title={item?.hover}>
                                    <div>
                                        <Select2 key={generateUUID()} item={item} defaultValue={defaultValue}/>
                                    </div>
                                </Tooltip>

                            }
                        )
                )}
            </Form>
        </>
    );
};

export default OptionSelect
