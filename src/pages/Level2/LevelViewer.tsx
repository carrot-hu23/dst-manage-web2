import React, {useEffect, useState} from "react";
import {Alert, Col, message, Row, Select, Tabs} from "antd";
import {parse} from "lua-json";
// @ts-expect-error luaparse does not ship TypeScript declarations.
import luaparse from "luaparse";
import './index.css';
import {useTranslation} from "react-i18next";
import i18n from "../../locales/i18n.tsx";

function getLevelObject(value: string): Record<string, any> {
    try {
        return parse(value)
    } catch (error) {
        message.warning(i18n.t("level.warning.lua.error"))
        console.log(error)
        return {}
    }
}

type LuaNode = {
    type: string;
    range: [number, number];
    fields?: {key?: {type: string; name?: string; raw?: string}; value: LuaNode}[];
};

function tableField(table: LuaNode, name: string) {
    if (table.type !== 'TableConstructorExpression') throw new Error('Expected a Lua table');
    // The last assignment wins when a key occurs more than once.
    return table.fields?.slice().reverse().find(({key}) =>
        key?.type === 'Identifier' ? key.name === name :
            key?.type === 'StringLiteral' && parse('return ' + key.raw) === name
    )?.value;
}

// Edit just the selected value. Reformatting the entire table loses comments
// and turns escaped line breaks in descriptions into invalid short strings.
function updateOverride(source: string, name: string, value: string) {
    const {body} = luaparse.parse(source, {ranges: true, comments: false});
    if (body.length !== 1 || body[0].type !== 'ReturnStatement' || body[0].arguments.length !== 1) {
        throw new Error('Expected a returned world configuration');
    }
    const root: LuaNode = body[0].arguments[0];
    const overrides = tableField(root, 'overrides');
    const current = overrides && tableField(overrides, name);
    const literal = JSON.stringify(value);
    let result: string;
    if (current) {
        const [start, end] = current.range;
        result = source.slice(0, start) + literal + source.slice(end);
    } else {
        const pos = (overrides ?? root).range[0] + 1;
        const pair = '[' + JSON.stringify(name) + ']=' + literal;
        const field = overrides ? pair : 'overrides={' + pair + '}';
        result = source.slice(0, pos) + field + ', ' + source.slice(pos);
    }
    if (parse(result)?.overrides?.[name] !== value) throw new Error('Invalid world setting');
    return result;
}

interface GroupProps {
    leveldataoverride: string;
    data: Record<string, Record<string, any>>;
    url: string;
    leveldataoverrideObject: Record<string, any>;
    onStateChange: (name: string, newValue: any) => void;
    changeValue: (value: string) => void;
}

const Group: React.FC<GroupProps> = ({
    leveldataoverride, data, url, leveldataoverrideObject, onStateChange, changeValue
}) => {
    function iconStyle(group: string, item: any) {
        const atlas = item.atlas ?? data[group].atlas
        const sheet = atlas.name ? `/misc/${atlas.name}.webp` : url
        // 游戏原图每格 128 像素，随面板发布的图集每格 64 像素。
        const x = Math.round(item.image.x * atlas.width / atlas.item_size) * 64
        const y = Math.round(item.image.y * atlas.height / atlas.item_size) * 64
        return {backgroundImage: `url(${sheet})`, backgroundPosition: `-${x}px -${y}px`}
    }

    return (
        <>
            {Object.keys(data ?? {})
                .sort((a, b) => data[a].order - data[b].order)
                .map(key =>
                    <div key={key} style={{ overflow: 'hidden' }}>
                        <h3>{data[key].text}</h3>
                        <Row gutter={[16, 16]}>
                            {Object.entries<Record<string, any>>(data[key].items)
                                .map(([key2, value]) =>
                                    <Col key={key2} xs={24} sm={12} md={8} lg={8} xl={4}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{
                                                width: '64px',
                                                height: '64px',
                                                flexShrink: 0,
                                                ...iconStyle(key, value)
                                            }}/>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <span>{value.text}</span>
                                                <Item
                                                    options={Object.entries<string>(value.desc ?? data[key].desc ?? {}).map(([value, label]) => ({value, label}))}
                                                    currentValue={leveldataoverrideObject?.[key2]}
                                                    defaultValue={value.value}
                                                    name={key2}
                                                    leveldataoverride={leveldataoverride ?? ''}
                                                    onStateChange={onStateChange}
                                                    changeValue={changeValue}
                                                />
                                            </div>
                                        </div>
                                    </Col>)
                            }
                        </Row>
                    </div>
                )}
        </>
    );
}

interface ItemProps {
    currentValue: any;
    defaultValue: any;
    options: Array<{ value: string; label: string }>;
    name: string;
    leveldataoverride: string,
    onStateChange: (name: string, newValue: any) => void;
    changeValue: (value: string) => void;
}

const Item: React.FC<ItemProps> = ({
                                       currentValue,
                                       defaultValue,
                                       options,
                                       name,
                                       leveldataoverride,
                                       onStateChange,
                                       changeValue
                                   }) => {
    const {t} = useTranslation();
    const isDefault = currentValue == null || currentValue === defaultValue;

    function handleChange(value: string) {
        try {
            changeValue(updateOverride(leveldataoverride, name, value));
            onStateChange(name, value);
        } catch (error) {
            console.log(error)
            message.warning(t("level.warning.lua.error"));
        }
    }

    const selectClassName = isDefault ? "" : "selected";
    return (
        <div>
            <Select
                style={{width: '100%'}}
                value={currentValue ?? defaultValue}
                onChange={handleChange}
                className={selectClassName}
                options={options}
            />
        </div>
    );
}

const LevelViewEditor: React.FC<{
    leveldataoverride?: string;
    dstWorldSetting: any;
    changeValue: (value: string) => void;
    porklandSetting: any;
}> = ({leveldataoverride, dstWorldSetting, changeValue, porklandSetting}) => {

    const {t} = useTranslation();
    const {i18n} = useTranslation();
    const [lang, setLang] = useState(i18n.language);
    useEffect(() => {
        const handleLanguageChange = (lng: string) => {
            setLang(lng);
        };

        i18n.on("languageChanged", handleLanguageChange);
        return () => {
            i18n.off("languageChanged", handleLanguageChange);
        };
    }, [i18n]);

    const [leveldataoverrideObject, setLeveldataoverrideObject] = useState<Record<string, any>>(getLevelObject(leveldataoverride || '')?.overrides);
    const [levelType, setLevelType] = useState<string>()
    useEffect(() => {
        const levelObject = getLevelObject(leveldataoverride || '');
        setLevelType(levelObject?.location);
        setLeveldataoverrideObject(levelObject?.overrides)
    }, [leveldataoverride]);

    // 获取世界默认值
    const forestWorldGenGroup = lang.includes('zh') ? dstWorldSetting.zh.forest.WORLDGEN_GROUP : dstWorldSetting.en.forest.WORLDGEN_GROUP;
    const forestWorldSettingsGroup = lang.includes('zh') ? dstWorldSetting.zh.forest.WORLDSETTINGS_GROUP : dstWorldSetting.en.forest.WORLDSETTINGS_GROUP;
    const cavesWorldGenGroup = lang.includes('zh') ? dstWorldSetting.zh.cave.WORLDGEN_GROUP : dstWorldSetting.en.cave.WORLDGEN_GROUP;
    const cavesWorldSettingsGroup = lang.includes('zh') ? dstWorldSetting.zh.cave.WORLDSETTINGS_GROUP : dstWorldSetting.en.cave.WORLDSETTINGS_GROUP;

    const porklandItems = [
        {
            label: t("level.worldSettings"),
            children: <Group
                leveldataoverride={leveldataoverride ?? ''}
                data={porklandSetting?.WORLDSETTINGS_GROUP}
                url={"/misc/customization_porkland.webp"}
                leveldataoverrideObject={leveldataoverrideObject}
                onStateChange={(name, newValue) => {
                    setLeveldataoverrideObject(current => ({...current, [name]: newValue}));
                }}
                changeValue={changeValue}
            />,
            key: '1'
        },
        {
            label: t("level.worldGeneration"),
            children: <Group
                leveldataoverride={leveldataoverride ?? ''}
                data={porklandSetting?.WORLDGEN_GROUP}
                url={"/misc/customization_porkland.webp"}
                leveldataoverrideObject={leveldataoverrideObject}
                onStateChange={(name, newValue) => {
                    setLeveldataoverrideObject(current => ({...current, [name]: newValue}));
                }}
                changeValue={changeValue}
            />,
            key: '2'
        }
    ];

    const forestItems = [
        {
            label: t("level.worldSettings"),
            children: <Group
                leveldataoverride={leveldataoverride ?? ''}
                data={forestWorldSettingsGroup}
                url={"/misc/worldsettings_customization.webp"}
                leveldataoverrideObject={leveldataoverrideObject}
                onStateChange={(name, newValue) => {
                    setLeveldataoverrideObject(current => ({...current, [name]: newValue}));
                }}
                changeValue={changeValue}
            />,
            key: '1'
        },
        {
            label: t("level.worldGeneration"),
            children: <Group
                leveldataoverride={leveldataoverride ?? ''}
                data={forestWorldGenGroup}
                url={"/misc/worldgen_customization.webp"}
                leveldataoverrideObject={leveldataoverrideObject}
                onStateChange={(name, newValue) => {
                    setLeveldataoverrideObject(current => ({...current, [name]: newValue}));
                }}
                changeValue={changeValue}
            />,
            key: '2'
        }
    ];

    const caveItems = [
        {
            label: t("level.worldSettings"),
            children: <Group
                leveldataoverride={leveldataoverride ?? ''}
                data={cavesWorldSettingsGroup}
                url={"/misc/worldsettings_customization.webp"}
                leveldataoverrideObject={leveldataoverrideObject}
                onStateChange={(name, newValue) => {
                    setLeveldataoverrideObject(current => ({...current, [name]: newValue}));
                }}
                changeValue={changeValue}
            />,
            key: 3,
        },
        {
            label: t("level.worldGeneration"),
            children: <Group
                leveldataoverride={leveldataoverride ?? ''}
                data={cavesWorldGenGroup}
                url={"/misc/worldgen_customization.webp"}
                leveldataoverrideObject={leveldataoverrideObject}
                onStateChange={(name, newValue) => {
                    setLeveldataoverrideObject(current => ({...current, [name]: newValue}));
                }}
                changeValue={changeValue}
            />,
            key: 4,
        },
    ];

    return (
        <>
            <div className={'scrollbar'} style={{
                "height": "calc(100vh - 420px)",
                "minHeight": "300px",
                overflowY: 'auto',
            }}>
                {levelType === 'forest' && <Tabs items={forestItems}/>}
                {levelType === 'cave' && <Tabs items={caveItems}/>}
                {levelType === 'porkland' && <Tabs items={porklandItems}/>}
                {(levelType !== 'forest' && levelType !== 'cave' && levelType !== 'porkland') && (
                    <Alert style={{marginBottom: '4px'}} message={`${t("level.warning.not.support.view")} ${levelType}`}
                           type="info" showIcon closable/>
                )}
            </div>
        </>
    );
}

export default LevelViewEditor;
